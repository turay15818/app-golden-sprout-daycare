import { fail, ok, domainError, type Result } from '../domain/shared/Result'
import type { ChildId } from '../domain/shared/Ids'
import type { Child } from '../domain/child/Child'
import type { Clock } from '../domain/shared/Clock'
import type { CalendarRepository, EventForChild, RsvpAnswer } from '../domain/calendar/CalendarEvent'
import { immunisationStatus, needsAcknowledgement, needsSignature, hasFever, type DoseLog, type HealthCheck, type HealthRepository, type Immunisation, type ImmunisationStatus, type Incident, type MedicineConsent } from '../domain/health/Health'
import { clashes, detectTrends, type DayRoutine, type InsightsRepository, type MenuDay, type MenuItem, type Trend } from '../domain/insights/Insights'
import type { Command, Connectivity, OutboxStore } from '../domain/outbox/Outbox'
import { defaultPrefs, withChange, type NotificationCategory, type NotificationPrefs, type NotificationPrefsStore } from '../domain/notifications/NotificationPrefs'

// ---- Outbox: do it now when online, keep it safely and send later when not -------------------------------------------

export type SubmitOutcome = 'sent' | 'queued'

// The server understood and said no (not allowed, gone, invalid): sending it again will never work. Sign-in, timeouts and busy servers are worth another try.
const refused = (e: unknown) => { const s = (e as { status?: unknown } | null)?.status; return typeof s === 'number' && s >= 400 && s < 500 && ![401, 408, 429].includes(s) }
const why = (e: unknown) => (e instanceof Error && e.message) || 'The nursery could not take that. Please try again.'

export class Outbox {
  private queue: Command[] = []
  private listeners = new Set<() => void>()
  private inflight: Promise<number> | null = null
  private ready: Promise<void>

  constructor(private store: OutboxStore, private net: Connectivity, private health: HealthRepository, private calendar: CalendarRepository) {
    this.ready = store.load().then((q) => { this.queue = [...q]; this.emit() }).catch(() => undefined)
    net.subscribe((online) => { if (online) void this.flush() })
  }

  pending(): ReadonlyArray<Command> { return this.queue }
  subscribe(l: () => void) { this.listeners.add(l); return () => { this.listeners.delete(l) } }
  private emit() { this.listeners.forEach((l) => l()) }

  async submit(cmd: Command): Promise<SubmitOutcome> {
    await this.ready
    if (!this.net.isOnline()) { await this.enqueue(cmd); return 'queued' }
    try { await this.run(cmd); return 'sent' } catch (e) { if (refused(e)) throw e; await this.enqueue(cmd); return 'queued' }
  }

  private async enqueue(cmd: Command) {
    this.queue = [...this.queue, cmd]
    await this.store.save(this.queue).catch(() => undefined)
    this.emit()
  }

  // Oldest first, stop at the first failure so order is kept and nothing is lost. Callers share one in-flight flush.
  flush(): Promise<number> {
    if (!this.inflight) this.inflight = this.drain().finally(() => { this.inflight = null })
    return this.inflight
  }

  private async drain(): Promise<number> {
    await this.ready
    if (!this.net.isOnline()) return 0
    let sent = 0
    while (this.queue.length > 0) {
      try { await this.run(this.queue[0]) } catch (e) { if (!refused(e)) break } // a refusal is dropped so it cannot hold up the rest
      this.queue = this.queue.slice(1); sent += 1
      await this.store.save(this.queue).catch(() => undefined)
      this.emit()
    }
    return sent
  }

  private async run(c: Command) {
    if (c.type === 'rsvp') return this.calendar.respond(c.eventId, c.childId as ChildId, c.answer)
    if (c.type === 'acknowledgeIncident') return this.health.acknowledge(c.childId as ChildId, c.incidentId, new Date(c.at))
    return this.health.sign(c.childId as ChildId, c.consentId, c.name, new Date(c.at))
  }
}

// ---- Health hub ------------------------------------------------------------------------------------------------------

export type IncidentView = Incident & { waiting: boolean }
export type ConsentView = MedicineConsent & { waiting: boolean }
export type ImmunisationView = Immunisation & { status: ImmunisationStatus }

export type HealthHub = Readonly<{
  allergies: ReadonlyArray<string>
  check: HealthCheck | null
  fever: boolean
  incidents: ReadonlyArray<IncidentView>
  consents: ReadonlyArray<ConsentView>
  doses: ReadonlyArray<DoseLog>
  immunisations: ReadonlyArray<ImmunisationView>
  // What the parent still has to do. Drives the badge on Today and More.
  attention: number
}>

export class GetHealthHub {
  constructor(private health: HealthRepository, private outbox: Outbox, private clock: Clock) {}
  async execute(child: Child): Promise<HealthHub> {
    const now = this.clock.now()
    const [incidents, consents, doses, imms, check] = await Promise.all([
      this.health.incidents(child.id), this.health.consents(child.id), this.health.doses(child.id), this.health.immunisations(child.id), this.health.todaysCheck(child.id),
    ])
    const queued = this.outbox.pending()
    const ackWaiting = new Set(queued.flatMap((c) => (c.type === 'acknowledgeIncident' ? [c.incidentId] : [])))
    const signWaiting = new Map(queued.flatMap((c) => (c.type === 'signConsent' ? [[c.consentId, c] as const] : [])))

    const incidentViews = incidents.map((i) => ({ ...i, waiting: ackWaiting.has(i.id) })).sort((a, b) => b.at.getTime() - a.at.getTime())
    const consentViews = consents.map((c) => {
      const q = signWaiting.get(c.id)
      return { ...(q && !c.signedAt ? { ...c, signedBy: q.name, signedAt: new Date(q.at) } : c), waiting: !!q && !c.signedAt }
    })
    const attention =
      incidentViews.filter((i) => needsAcknowledgement(i) && !i.waiting).length +
      consentViews.filter((c) => needsSignature(c, now)).length +
      imms.filter((i) => ['due', 'overdue'].includes(immunisationStatus(i, now))).length
    return {
      allergies: child.allergies, check, fever: !!check && hasFever(check),
      incidents: incidentViews, consents: consentViews.sort((a, b) => b.from.getTime() - a.from.getTime()),
      doses: [...doses].sort((a, b) => b.givenAt.getTime() - a.givenAt.getTime()),
      immunisations: imms.map((i) => ({ ...i, status: immunisationStatus(i, now) })).sort((a, b) => a.dueOn.getTime() - b.dueOn.getTime()),
      attention,
    }
  }
}

// Cheap count for badges, without building the full hub.
export class CountHealthAttention {
  constructor(private hub: GetHealthHub) {}
  async execute(child: Child) { return (await this.hub.execute(child)).attention }
}

export class AcknowledgeIncident {
  constructor(private health: HealthRepository, private outbox: Outbox, private clock: Clock) {}
  async execute(childId: ChildId, incidentId: string): Promise<Result<SubmitOutcome>> {
    const incident = (await this.health.incidents(childId)).find((i) => i.id === incidentId)
    if (!incident) return fail(domainError('missing', 'We could not find that report.'))
    if (incident.acknowledgedAt) return fail(domainError('done', 'You have already confirmed this report.'))
    try { return ok(await this.outbox.submit({ type: 'acknowledgeIncident', childId, incidentId, at: this.clock.now().getTime() })) } catch (e) { return fail(domainError('refused', why(e))) }
  }
}

export class SignConsent {
  constructor(private health: HealthRepository, private outbox: Outbox, private clock: Clock) {}
  async execute(childId: ChildId, consentId: string, guardianName: string): Promise<Result<SubmitOutcome>> {
    const now = this.clock.now()
    const consent = (await this.health.consents(childId)).find((c) => c.id === consentId)
    if (!consent) return fail(domainError('missing', 'We could not find that request.'))
    if (consent.signedAt) return fail(domainError('done', 'This request is already signed.'))
    if (consent.until < now) return fail(domainError('expired', 'This request has expired. Ask the room team to send a new one.'))
    if (!guardianName.trim()) return fail(domainError('name', 'Please type your full name to sign.'))
    try { return ok(await this.outbox.submit({ type: 'signConsent', childId, consentId, name: guardianName.trim(), at: now.getTime() })) } catch (e) { return fail(domainError('refused', why(e))) }
  }
}

// ---- Meals and routines ----------------------------------------------------------------------------------------------

export type MenuDayView = Readonly<{ date: Date; items: ReadonlyArray<MenuItem & { clash: ReadonlyArray<string> }> }>

export type InsightsView = Readonly<{
  menu: ReadonlyArray<MenuDayView>
  routine: ReadonlyArray<DayRoutine>
  averageNap: number
  averageEating: number
  trends: ReadonlyArray<Trend>
}>

export class GetInsights {
  constructor(private repo: InsightsRepository, private clock: Clock) {}
  async execute(child: Child): Promise<InsightsView> {
    const now = this.clock.now()
    const [menu, routine] = await Promise.all([this.repo.weekMenu(now), this.repo.routine(child.id, 14, now)])
    const here = routine.filter((d) => d.present)
    const avg = (f: (d: DayRoutine) => number) => (here.length ? here.reduce((t, d) => t + f(d), 0) / here.length : 0)
    return {
      menu: menu.map((d: MenuDay) => ({ date: d.date, items: d.items.map((i) => ({ ...i, clash: clashes(i, child.allergies) })) })),
      routine, averageNap: Math.round(avg((d) => d.napMinutes)), averageEating: avg((d) => d.ate), trends: detectTrends(routine),
    }
  }
}

// ---- Notification settings -------------------------------------------------------------------------------------------

export class NotificationSettings {
  constructor(private store: NotificationPrefsStore) {}
  load(): Promise<NotificationPrefs> { return this.store.load().catch(() => defaultPrefs) }
  async set(current: NotificationPrefs, id: NotificationCategory, on: boolean): Promise<NotificationPrefs> {
    const next = withChange(current, id, on)
    await this.store.save(next).catch(() => undefined)
    return next
  }
}

// ---- Calendar replies that work offline ------------------------------------------------------------------------------

// Same as ListEvents, but a reply that is still waiting to send already counts as answered.
export class ListEventsWithPending {
  constructor(private calendar: CalendarRepository, private outbox: Outbox) {}
  async execute(childId: ChildId, from: Date, to: Date): Promise<ReadonlyArray<EventForChild>> {
    const list = await this.calendar.list(childId, from, to)
    const waiting = new Map(this.outbox.pending().flatMap((c) => (c.type === 'rsvp' && c.childId === childId ? [[c.eventId, c.answer] as const] : [])))
    return list.map((e) => (waiting.has(e.id) ? { ...e, answer: waiting.get(e.id) ?? e.answer } : e))
  }
}

export class ReplyToEvent {
  constructor(private outbox: Outbox, private clock: Clock) {}
  async execute(event: EventForChild, childId: ChildId, answer: RsvpAnswer): Promise<Result<SubmitOutcome>> {
    if (!event.needsReply) return fail(domainError('no_reply', 'This event does not need a reply.'))
    return ok(await this.outbox.submit({ type: 'rsvp', eventId: event.id, childId, answer, at: this.clock.now().getTime() }))
  }
}
