import { ApiClient, SessionEvents, type Tokens, type TokenStore } from '../src/infrastructure/http/ApiClient'
import { HttpSchoolDesk } from '../src/infrastructure/http/HttpSchoolDesk'

class MemStore implements TokenStore {
  constructor(public t: Tokens | null = { access: 'S', accessExpiresAt: 9e12, refresh: 'R'.repeat(30) }) {}
  async read() { return this.t }
  async write(t: Tokens) { this.t = t }
  async clear() { this.t = null }
}
const reply = (status: number, body?: unknown) => ({ status, ok: status >= 200 && status < 300, json: async () => body }) as unknown as Response
const setup = (data: unknown = {}) => {
  const calls: { method: string; url: string; body?: unknown }[] = []
  const f = (async (url: string, init: RequestInit) => { calls.push({ method: init.method as string, url, body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined }); return reply(200, { data }) }) as unknown as typeof fetch
  const api = new ApiClient('https://api.test/api/v1/web/parent', new MemStore(), new SessionEvents(), f)
  api.setAudience('staff')
  return { calls, desk: new HttpSchoolDesk(api) }
}
const STAFF = 'https://api.test/api/v1/web/staff/ops'

describe('the school desk talks to the staff door', () => {
  it('reads the dashboard and the room list', async () => {
    const a = setup({ day: '2026-11-12' }); await a.desk.dashboard()
    expect(a.calls[0]).toMatchObject({ method: 'GET', url: `${STAFF}/dashboard` })
    const b = setup({ rooms: [], restricted: true }); expect(await b.desk.rooms()).toEqual({ rooms: [], restricted: true })
    expect(b.calls[0].url).toBe(`${STAFF}/rooms`)
  })
  it('reads one room or everyone', async () => {
    const a = setup({ day: 'd', children: [] }); await a.desk.roster(); await a.desk.roster('r1')
    expect(a.calls.map((c) => c.url)).toEqual([`${STAFF}/roster`, `${STAFF}/roster?roomId=r1`])
  })
  it('marks one child absent with a reason, and signs several in at once', async () => {
    const a = setup({ done: 3 })
    await a.desk.mark('c1', { status: 'absent', reason: 'sick' })
    expect(a.calls[0]).toMatchObject({ method: 'PUT', url: `${STAFF}/attendance/c1`, body: { status: 'absent', reason: 'sick' } })
    expect(await a.desk.signInMany(['c1', 'c2', 'c3'])).toBe(3)
    expect(a.calls[1]).toMatchObject({ method: 'POST', url: `${STAFF}/attendance/bulk`, body: { childIds: ['c1', 'c2', 'c3'] } })
  })
})

import { countStates, filterKids, withState, type Kid } from '../src/domain/school/School'
const kid = (id: string, state: Kid['state']): Kid => ({ id, name: id, firstName: id, lastName: '', dob: '', ageMonths: 20, roomId: 'r', roomName: 'R', state, in: null, out: null, absenceReason: null, collectedBy: null, collectedRelationship: null, allergies: [], onMedicine: false, photoId: null })
describe('the room board', () => {
  const kids = [kid('a', 'expected'), kid('b', 'present'), kid('c', 'present'), kid('d', 'absent'), kid('e', 'out')]
  it('counts and filters by state', () => {
    expect(countStates(kids)).toEqual({ all: 5, expected: 1, present: 2, out: 1, absent: 1 })
    expect(filterKids(kids, 'present').map((k) => k.id)).toEqual(['b', 'c'])
    expect(filterKids(kids, 'all')).toHaveLength(5)
  })
  it('shows a change at once on one child only, and undo clears the reason', () => {
    const next = withState(kids, 'a', 'absent', 'sick')
    expect(next.find((k) => k.id === 'a')).toMatchObject({ state: 'absent', absenceReason: 'sick' })
    expect(next.filter((k) => k.state === 'absent')).toHaveLength(2)
    expect(withState(next, 'a', 'expected').find((k) => k.id === 'a')).toMatchObject({ state: 'expected', absenceReason: null })
  })
})

import { amountText, progress, type Entry, type SheetData } from '../src/domain/school/School'
describe('the daily sheet through the desk', () => {
  it('adds one entry to many children, removes one, saves mood and note, sends, reports an incident', async () => {
    const a = setup({ added: 2, skipped: 1, sent: 2 })
    expect(await a.desk.addEntries({ childIds: ['c1', 'c2', 'c3'], kind: 'meal', detail: 'Lunch', amount: 3 })).toMatchObject({ added: 2, skipped: 1 })
    await a.desk.removeEntry('e1'); await a.desk.saveSheet('c1', { mood: 'happy', note: 'Good day' }); await a.desk.sendSheets(['c1', 'c2'])
    await a.desk.reportIncident({ childId: 'c1', kind: 'bump', what: 'Bumped head', actionTaken: 'Cold pack', parentTold: true })
    expect(a.calls.map((c) => `${c.method} ${c.url.replace(STAFF, '')}`)).toEqual(['POST /sheets/entries', 'DELETE /sheets/entries/e1', 'PUT /sheets/c1', 'POST /sheets/send', 'POST /health/incidents'])
    expect(a.calls[0].body).toMatchObject({ childIds: ['c1', 'c2', 'c3'], kind: 'meal', amount: 3 })
    expect(a.calls[4].body).toMatchObject({ childId: 'c1', parentTold: true })
  })
  it('words an entry the way a parent reads it, and counts what is filled in', () => {
    const e = (kind: Entry['kind'], amount: number | null): Entry => ({ id: 'x', kind, at: '10:00', detail: '', amount })
    expect(amountText(e('meal', 3))).toBe('Ate all'); expect(amountText(e('drink', 1))).toBe('Drank a little'); expect(amountText(e('nap', 90))).toBe('1h 30m'); expect(amountText(e('nappy', null))).toBe('')
    const s: SheetData = { mood: null, note: null, sentAt: null, entries: [] }
    expect(progress(s)).toBe(0); expect(progress({ ...s, mood: 'happy', entries: [e('meal', 2)] })).toBe(2)
  })
})

import { isPickupCode, parseLeones, le } from '../src/domain/school/School'
describe('pickup, children and fees through the desk', () => {
  it('looks up a code, releases children to a named adult, and sends the way it was verified', async () => {
    const a = setup({ released: 2 })
    await a.desk.lookupCode('123456')
    expect(await a.desk.release(['c1', 'c2'], { personId: 'p1', verifiedBy: 'code' })).toBe(2)
    expect(a.calls.map((c) => `${c.method} ${c.url.replace(STAFF, '')}`)).toEqual(['POST /pickup/lookup', 'POST /pickup/release'])
    expect(a.calls[1].body).toEqual({ childIds: ['c1', 'c2'], personId: 'p1', verifiedBy: 'code' })
  })
  it('searches children and families, opens one, records a payment and a charge', async () => {
    const a = setup({ children: [], families: [] })
    await a.desk.children('ama'); await a.desk.families('k m'); await a.desk.childFile('c1'); await a.desk.family('f1')
    await a.desk.recordPayment('i1', { amount: 1500, method: 'cash' }); await a.desk.addCharge('c1', { description: 'Trip', amount: 20000, dueOn: '2026-12-01' })
    expect(a.calls.map((c) => `${c.method} ${c.url.replace(STAFF, '')}`)).toEqual(['GET /children?q=ama', 'GET /families?q=k%20m', 'GET /children/c1', 'GET /families/f1', 'POST /invoices/i1/payments', 'POST /children/c1/invoices'])
  })
  it('accepts only six-digit codes and whole positive leone amounts', () => {
    expect(isPickupCode('123456')).toBe(true); expect(isPickupCode('12345')).toBe(false); expect(isPickupCode('12345a')).toBe(false); expect(isPickupCode('1234567')).toBe(false)
    expect(parseLeones('1,500')).toBe(1500); expect(parseLeones(' 20000 ')).toBe(20000)
    expect(parseLeones('0')).toBeNull(); expect(parseLeones('-5')).toBeNull(); expect(parseLeones('12.5')).toBeNull(); expect(parseLeones('')).toBeNull(); expect(parseLeones('1e6')).toBeNull()
    expect(le(1500)).toBe('Le 1,500')
  })
})

import { canStartMessage } from '../src/domain/school/School'
describe('staff messaging', () => {
  it('the switch decides who may start a conversation; owner and manager always may', () => {
    expect(canStartMessage('owner', false)).toBe(true); expect(canStartMessage('manager', false)).toBe(true)
    expect(canStartMessage('teacher', false)).toBe(false); expect(canStartMessage('frontdesk', false)).toBe(false)
    expect(canStartMessage('teacher', true)).toBe(true); expect(canStartMessage('frontdesk', true)).toBe(true)
  })
  it('reads the inbox and a thread, replies, starts a conversation, reads and sets the switch', async () => {
    const a = setup({ unread: 3, staffMayMessageParents: true, guardians: [{ personId: 'p1', name: 'Kadiatu', phone: '1' }], id: 'conv1' })
    expect(await a.desk.unread()).toBe(3); expect(await a.desk.messagingPolicy()).toBe(true); expect(await a.desk.setMessagingPolicy(false)).toBe(true)
    expect(await a.desk.guardiansOf('c1')).toHaveLength(1)
    expect(await a.desk.startConversation({ childId: 'c1', personId: 'p1', subject: 'Hello', text: 'Hi' })).toBe('conv1')
    await a.desk.reply('conv1', 'Thanks'); await a.desk.inboxThread('conv1'); await a.desk.inbox()
    expect(a.calls.map((c) => `${c.method} ${c.url.replace(STAFF, '')}`)).toEqual(['GET /inbox/unread', 'GET /messages/policy', 'PUT /messages/policy', 'GET /children/c1/guardians', 'POST /conversations', 'POST /inbox/conv1/reply', 'GET /inbox/conv1', 'GET /inbox'])
    expect(a.calls[2].body).toEqual({ staffMayMessageParents: false })
  })
})

import { reconcile } from '../src/domain/school/School'
describe('a refresh during a save', () => {
  const server = [kid('a', 'expected'), kid('b', 'expected')]
  const local = [kid('a', 'present'), kid('b', 'expected')]
  it('keeps the child that is still saving, and takes the server for the rest', () => {
    const r = reconcile([kid('a', 'expected'), kid('b', 'absent')], local, new Set(['a']))
    expect(r.map((k) => k.state)).toEqual(['present', 'absent'])
  })
  it('takes the server whole when nothing is saving', () => expect(reconcile(server, local, new Set()).map((k) => k.state)).toEqual(['expected', 'expected']))
  it('a child the server no longer lists is dropped', () => expect(reconcile([kid('b', 'expected')], local, new Set(['a'])).map((k) => k.id)).toEqual(['b']))
})

import { looksLikePass } from '../src/domain/school/School'
describe('photos and the scanned pass', () => {
  it('sends a scanned pass to the lookup, and recognises only a pass-shaped scan', async () => {
    const a = setup({})
    await a.desk.lookupPass('GSP1|123456|1794000000|abcdefghijklmnopqrstuvwxyz012345')
    expect(a.calls[0]).toMatchObject({ url: `${STAFF}/pickup/lookup`, body: { payload: 'GSP1|123456|1794000000|abcdefghijklmnopqrstuvwxyz012345' } })
    expect(looksLikePass('GSP1|123456|1794000000|abcdefghijklmnopqrstuvwxyz012345')).toBe(true)
    for (const bad of ['', '123456', 'https://evil.example', 'GSP1|12345|1794000000|abcdefghijklmnopqrstuvwxyz012345', 'GSP1|123456|1|abc']) expect(looksLikePass(bad)).toBe(false)
  })
  it('uploads a picture as a form, then makes it the main one', async () => {
    const a = setup({ id: 'ph1' })
    await a.desk.uploadPhoto('c1', { uri: 'file:///x.jpg', type: 'image/jpeg', name: 'x.jpg' })
    expect(a.calls.map((c) => `${c.method} ${c.url.replace(STAFF, '')}`)).toEqual(['POST /children/c1/photos', 'PUT /children/c1/photos/ph1/primary'])
  })
  it('gives the picture address and a fresh token for the thumbnail', async () => {
    const a = setup({})
    expect(await a.desk.photoSource('c1', 'ph1')).toEqual({ uri: `${STAFF}/children/c1/photos/ph1/thumb`, headers: { authorization: 'Bearer S' } })
  })
})
