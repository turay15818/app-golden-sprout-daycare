import { ApiClient, ApiError, SessionEvents, type Tokens, type TokenStore } from '../src/infrastructure/http/ApiClient'
import { QueuedSchoolDesk } from '../src/infrastructure/http/QueuedSchoolDesk'
import { overlay, type QueuedAction, type QueueStore } from '../src/domain/school/OfflineQueue'
import type { Kid, Roster } from '../src/domain/school/School'

const jwt = (sub: string) => `h.${Buffer.from(JSON.stringify({ sub })).toString('base64url')}.s`
class MemTokens implements TokenStore {
  constructor(public t: Tokens | null) {}
  async read() { return this.t }
  async write(t: Tokens) { this.t = t }
  async clear() { this.t = null }
}
class MemQueue implements QueueStore {
  items: QueuedAction[] = []
  async load() { return this.items }
  async save(a: ReadonlyArray<QueuedAction>) { this.items = [...a] }
}
const kid = (id: string, state: Kid['state'] = 'expected'): Kid => ({ id, name: `${id} X`, firstName: id, lastName: 'X', dob: '2024-01-01', ageMonths: 20, roomId: 'r', roomName: 'Room', state, in: null, out: null, absenceReason: null, collectedBy: null, collectedRelationship: null, allergies: [], onMedicine: false, photoId: null })
const roster: Roster = { day: '2026-11-13', children: [kid('ina'), kid('tom')] }
const reply = (status: number, data?: unknown, code?: string) => ({ status, ok: status < 300, json: async () => (status < 300 ? { data } : { code, message: 'no' }) }) as unknown as Response

function setup(user = 'u1') {
  const sent: { method: string; url: string; body: any }[] = []
  let online = true
  let refuse: { url: RegExp; status: number; code: string } | null = null
  const f = (async (url: string, init: RequestInit) => {
    if (!online) throw new TypeError('Network request failed')
    sent.push({ method: init.method as string, url, body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined })
    if (refuse && refuse.url.test(url)) return reply(refuse.status, undefined, refuse.code)
    return reply(200, url.endsWith('/roster') ? roster : { done: 1 })
  }) as unknown as typeof fetch
  const tokens = new MemTokens({ access: jwt(user), accessExpiresAt: 9e12, refresh: 'R'.repeat(30) })
  const api = new ApiClient('https://api.test/api/v1/web/parent', tokens, new SessionEvents(), f)
  api.setAudience('staff')
  const store = new MemQueue()
  const desk = new QueuedSchoolDesk(api, store, () => api.userId(), () => new Date('2026-11-13T07:30:00.000Z'))
  return { desk, store, sent, tokens, api, go: (v: boolean) => { online = v }, refuse: (r: typeof refuse) => { refuse = r } }
}

describe('overlay', () => {
  it('applies saved sign-ins and absences on top of a roster, in order', () => {
    const q: QueuedAction[] = [
      { id: '1', userId: 'u', at: 't', label: 'Ina', kind: 'mark', childId: 'ina', status: 'present' },
      { id: '2', userId: 'u', at: 't', label: 'Tom', kind: 'mark', childId: 'tom', status: 'absent', reason: 'sick' },
    ]
    const r = overlay(roster, q)
    expect(r.children.map((k) => [k.id, k.state, k.absenceReason])).toEqual([['ina', 'present', null], ['tom', 'absent', 'sick']])
    expect(roster.children[0].state).toBe('expected')
  })
  it('a bulk sign-in only moves the children who were expected', () => {
    const base: Roster = { day: 'd', children: [kid('ina'), kid('tom', 'absent'), kid('tia', 'out')] }
    const r = overlay(base, [{ id: '1', userId: 'u', at: 't', label: '3 children', kind: 'signInMany', childIds: ['ina', 'tom', 'tia'] }])
    expect(r.children.map((k) => k.state)).toEqual(['present', 'present', 'out'])
  })
})

describe('the staff desk with no signal', () => {
  it('saves a sign-in on the phone, shows it, and sends it with the time it happened once back online', async () => {
    const a = setup()
    await a.desk.roster()                       // seen while online
    a.go(false)
    await a.desk.mark('ina', { status: 'present' })
    expect(a.desk.waiting()).toBe(1)
    expect(a.store.items[0]).toMatchObject({ kind: 'mark', childId: 'ina', userId: 'u1', at: '2026-11-13T07:30:00.000Z' })
    expect((await a.desk.roster()).children[0].state).toBe('present')   // offline: last roster plus what is saved
    a.go(true)
    a.sent.length = 0
    await a.desk.flush()
    expect(a.sent[0]).toMatchObject({ method: 'PUT', url: expect.stringContaining('/attendance/ina'), body: { status: 'present', capturedAt: '2026-11-13T07:30:00.000Z' } })
    expect(a.desk.waiting()).toBe(0)
    expect(a.store.items).toEqual([])
  })
  it('keeps the order and stops at the first one that cannot be sent', async () => {
    const a = setup()
    a.go(false)
    await a.desk.mark('ina', { status: 'present' })
    await a.desk.signInMany(['tom'])
    expect(a.desk.waiting()).toBe(2)
    await a.desk.flush()                        // still offline
    expect(a.desk.waiting()).toBe(2)
    a.go(true); a.sent.length = 0
    await a.desk.flush()
    expect(a.sent.map((s) => s.url.split('/ops')[1])).toEqual(['/attendance/ina', '/attendance/bulk'])
    expect(a.sent[1].body).toMatchObject({ childIds: ['tom'], capturedAt: '2026-11-13T07:30:00.000Z' })
  })
  it('older saved work is sent before a new action', async () => {
    const a = setup()
    a.go(false); await a.desk.mark('ina', { status: 'present' }); a.go(true); a.sent.length = 0
    await a.desk.mark('tom', { status: 'present' })
    expect(a.sent.map((s) => s.url.split('/ops')[1])).toEqual(['/attendance/ina', '/attendance/tom'])
  })
  it('a refused one is dropped with a plain note and the rest still go', async () => {
    const a = setup()
    await a.desk.roster()
    a.go(false)
    await a.desk.mark('ina', { status: 'present' })
    await a.desk.mark('tom', { status: 'present' })
    a.go(true); a.refuse({ url: /attendance\/ina/, status: 409, code: 'ALREADY_COLLECTED' }); a.sent.length = 0
    await a.desk.flush()
    expect(a.desk.waiting()).toBe(0)
    expect(a.sent).toHaveLength(2)
    expect(a.desk.problems()).toEqual(['ina’s change was not applied: no.'])
    a.desk.clearProblems(); expect(a.desk.problems()).toEqual([])
  })
  it('a server refusal while online is shown, not saved', async () => {
    const a = setup()
    a.refuse({ url: /attendance/, status: 422, code: 'REASON_NEEDED' })
    await expect(a.desk.mark('ina', { status: 'absent' })).rejects.toBeInstanceOf(ApiError)
    expect(a.desk.waiting()).toBe(0)
  })
  it('work saved by one person is not sent under another person’s sign-in', async () => {
    const a = setup('u1')
    a.go(false); await a.desk.mark('ina', { status: 'present' }); a.go(true)
    a.tokens.t = { access: jwt('u2'), accessExpiresAt: 9e12, refresh: 'R'.repeat(30) }
    a.sent.length = 0
    await a.desk.flush()
    expect(a.sent).toEqual([])
    expect(a.store.items).toHaveLength(1)
    a.tokens.t = { access: jwt('u1'), accessExpiresAt: 9e12, refresh: 'R'.repeat(30) }
    await a.desk.flush()
    expect(a.store.items).toEqual([])
  })
  it('with no roster ever seen and no signal, the error shows', async () => {
    const a = setup(); a.go(false)
    await expect(a.desk.roster()).rejects.toMatchObject({ code: 'NETWORK' })
  })
})
