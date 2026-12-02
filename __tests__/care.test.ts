import { AcknowledgeIncident, GetHealthHub, GetInsights, NotificationSettings, Outbox, ReplyToEvent, SignConsent, ListEventsWithPending } from '../src/application/careUseCases'
import { immunisationStatus } from '../src/domain/health/Health'
import { clashes, detectTrends, type DayRoutine } from '../src/domain/insights/Insights'
import type { Command, OutboxStore } from '../src/domain/outbox/Outbox'
import { defaultPrefs, withChange, type NotificationPrefs, type NotificationPrefsStore } from '../src/domain/notifications/NotificationPrefs'
import { ManualConnectivity } from '../src/infrastructure/device/ManualConnectivity'
import { InMemoryCalendarRepository, InMemoryHealthRepository, InMemoryInsightsRepository } from '../src/infrastructure/inMemory/repositories'
import { aminataId, children, ibrahimId } from '../src/infrastructure/inMemory/seed'
import type { EventForChild } from '../src/domain/calendar/CalendarEvent'

const clock = { now: () => new Date() }
class MemoryOutboxStore implements OutboxStore { saved: ReadonlyArray<Command> = []; async load() { return this.saved } async save(c: ReadonlyArray<Command>) { this.saved = c } }
const aminata = children.find((c) => c.id === aminataId)!
const ibrahim = children.find((c) => c.id === ibrahimId)!

function setup(initial: ReadonlyArray<Command> = []) {
  const store = new MemoryOutboxStore(); store.saved = initial
  const net = new ManualConnectivity()
  const health = new InMemoryHealthRepository()
  const calendar = new InMemoryCalendarRepository()
  const outbox = new Outbox(store, net, health, calendar)
  return { store, net, health, calendar, outbox, hub: new GetHealthHub(health, outbox, clock) }
}

describe('health hub', () => {
  it('counts what still needs the parent: unread incident, unsigned medicine, due and overdue vaccines', async () => {
    const { hub } = setup()
    const v = await hub.execute(aminata)
    expect(v.attention).toBe(4)
    expect(v.fever).toBe(false)
    expect(v.immunisations.map((i) => i.status)).toEqual(expect.arrayContaining(['overdue', 'due', 'given']))
  })
  it('only counts what is actually due for the infant', async () => {
    expect((await setup().hub.execute(ibrahim)).attention).toBe(1) // dose 2 falls due inside a month; nothing else is open
  })
  it('confirms an incident once and refuses a second time', async () => {
    const { health, outbox, hub } = setup()
    const ack = new AcknowledgeIncident(health, outbox, clock)
    const first = await ack.execute(aminataId, 'inc-1')
    expect(first).toEqual({ ok: true, value: 'sent' })
    expect((await ack.execute(aminataId, 'inc-1')).ok).toBe(false)
    expect((await hub.execute(aminata)).attention).toBe(3)
  })
  it('refuses to sign without a name, or for an unknown request', async () => {
    const { health, outbox } = setup()
    const sign = new SignConsent(health, outbox, clock)
    expect((await sign.execute(aminataId, 'mc-1', '   ')).ok).toBe(false)
    expect((await sign.execute(aminataId, 'nope', 'Fatmata Kamara')).ok).toBe(false)
  })
  it('classifies vaccines by how close they are', () => {
    const now = new Date(2026, 5, 15)
    const mk = (days: number, given = false) => ({ id: 'x', childId: aminataId, vaccine: 'V', dueOn: new Date(2026, 5, 15 + days), ...(given ? { givenOn: new Date(2026, 5, 1) } : {}) })
    expect([immunisationStatus(mk(-1), now), immunisationStatus(mk(10), now), immunisationStatus(mk(90), now), immunisationStatus(mk(-50, true), now)]).toEqual(['overdue', 'due', 'upcoming', 'given'])
  })
})

describe('offline outbox', () => {
  it('queues while offline, shows it as waiting, and sends in order when back online', async () => {
    const { net, outbox, health, hub, store } = setup()
    net.set(false)
    const ack = await new AcknowledgeIncident(health, outbox, clock).execute(aminataId, 'inc-1')
    const sign = await new SignConsent(health, outbox, clock).execute(aminataId, 'mc-1', 'Fatmata Kamara')
    expect([ack, sign]).toEqual([{ ok: true, value: 'queued' }, { ok: true, value: 'queued' }])
    expect(store.saved).toHaveLength(2)
    const during = await hub.execute(aminata)
    expect(during.incidents.find((i) => i.id === 'inc-1')?.waiting).toBe(true)
    expect(during.consents.find((c) => c.id === 'mc-1')?.waiting).toBe(true)
    expect(during.attention).toBe(2) // only the two vaccines are left
    net.set(true)
    await outbox.flush()
    expect(outbox.pending()).toHaveLength(0)
    expect(store.saved).toHaveLength(0)
    const after = await hub.execute(aminata)
    expect(after.incidents.find((i) => i.id === 'inc-1')?.acknowledgedAt).toBeDefined()
    expect(after.consents.find((c) => c.id === 'mc-1')?.signedBy).toBe('Fatmata Kamara')
  })
  it('keeps work it could not send, and survives a restart', async () => {
    const first = setup()
    first.net.set(false)
    await first.outbox.submit({ type: 'acknowledgeIncident', childId: aminataId, incidentId: 'inc-1', at: Date.now() })
    const restarted = setup(first.store.saved)
    await restarted.outbox.flush()
    expect(restarted.outbox.pending()).toHaveLength(0)
    expect((await restarted.health.incidents(aminataId)).find((i) => i.id === 'inc-1')?.acknowledgedAt).toBeDefined()
  })
  it('keeps a command when the server call fails and retries it later', async () => {
    const { outbox, health, net } = setup()
    const boom = jest.spyOn(health, 'acknowledge').mockRejectedValueOnce(new Error('timeout'))
    expect(await outbox.submit({ type: 'acknowledgeIncident', childId: aminataId, incidentId: 'inc-1', at: Date.now() })).toBe('queued')
    expect(outbox.pending()).toHaveLength(1)
    boom.mockRestore()
    net.set(false); net.set(true)
    await new Promise((r) => setTimeout(r, 400))
    expect(outbox.pending()).toHaveLength(0)
  })
  it('counts a queued calendar reply as answered', async () => {
    const { net, outbox, calendar } = setup()
    const day = 86_400_000
    const list = new ListEventsWithPending(calendar, outbox)
    const trip = (await list.execute(aminataId, new Date(), new Date(Date.now() + 30 * day))).find((e) => e.needsReply) as EventForChild
    net.set(false)
    expect(await new ReplyToEvent(outbox, clock).execute(trip, aminataId, 'going')).toEqual({ ok: true, value: 'queued' })
    const again = (await list.execute(aminataId, new Date(), new Date(Date.now() + 30 * day))).find((e) => e.id === trip.id)
    expect(again?.answer).toBe('going')
    const sibling = (await list.execute(ibrahimId, new Date(), new Date(Date.now() + 30 * day))).find((e) => e.id === trip.id)
    expect(sibling?.answer ?? null).toBe(null)
  })
})

describe('meals and naps', () => {
  const day = (i: number, nap: number, ate: number, present = true): DayRoutine => ({ date: new Date(2026, 5, 1 + i), napMinutes: nap, ate, present })
  it('matches allergies to menu allergens', () => {
    expect(clashes({ meal: 'lunch', name: 'x', allergens: ['peanuts', 'fish'] }, ['Peanuts'])).toEqual(['peanuts'])
    expect(clashes({ meal: 'lunch', name: 'x', allergens: ['milk'] }, ['Peanuts'])).toEqual([])
  })
  it('flags a clear drop in naps and a dip in appetite, but not normal variation', () => {
    const steady = Array.from({ length: 8 }, (_, i) => day(i, 90, 2.6))
    expect(detectTrends(steady)).toEqual([])
    const dropped = [...Array.from({ length: 5 }, (_, i) => day(i, 90, 2.6)), day(5, 55, 1.8), day(6, 60, 1.9), day(7, 58, 1.8)]
    const kinds = detectTrends(dropped).map((t) => t.kind)
    expect(kinds).toEqual(expect.arrayContaining(['nap', 'eating']))
  })
  it('says nothing with too little history', () => { expect(detectTrends([day(0, 90, 2.5), day(1, 40, 1)])).toEqual([]) })
  it('finds the seeded nap change for Aminata and flags the peanut menu items', async () => {
    const v = await new GetInsights(new InMemoryInsightsRepository(), clock).execute(aminata)
    expect(v.trends.some((t) => t.kind === 'nap')).toBe(true)
    expect(v.menu.flatMap((d) => d.items).some((i) => i.clash.includes('peanuts'))).toBe(true)
    const baby = await new GetInsights(new InMemoryInsightsRepository(), clock).execute(ibrahim)
    expect(baby.menu.flatMap((d) => d.items).every((i) => i.clash.length === 0)).toBe(true)
  })
})

describe('notification settings', () => {
  it('never lets safety alerts be switched off', () => {
    expect(withChange(defaultPrefs, 'safety', false).safety).toBe(true)
    expect(withChange(defaultPrefs, 'chat', false).chat).toBe(false)
  })
  it('saves a change and survives a broken store', async () => {
    let saved: NotificationPrefs | null = null
    const ok: NotificationPrefsStore = { load: async () => defaultPrefs, save: async (p) => { saved = p } }
    const next = await new NotificationSettings(ok).set(defaultPrefs, 'fees', false)
    expect(next.fees).toBe(false); expect(saved).toEqual(next)
    const broken: NotificationPrefsStore = { load: async () => { throw new Error('x') }, save: async () => { throw new Error('x') } }
    expect(await new NotificationSettings(broken).load()).toEqual(defaultPrefs)
    expect((await new NotificationSettings(broken).set(defaultPrefs, 'chat', false)).chat).toBe(false)
  })
})
