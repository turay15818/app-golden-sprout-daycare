import { HttpCollectorRepository } from '../src/infrastructure/http/HttpCollectorRepository'
import { HttpHealthRepository } from '../src/infrastructure/http/HttpHealthRepository'
import { HttpMessageRepository } from '../src/infrastructure/http/HttpMessageRepository'
import { HttpPhotoRepository } from '../src/infrastructure/http/HttpPhotoRepository'
import { HttpPickupRepository } from '../src/infrastructure/http/HttpPickupRepository'
import { AcknowledgeIncident, GetHealthHub, Outbox } from '../src/application/careUseCases'
import { SendMessage, StartThread } from '../src/application/useCases'
import { ApiError, type ApiClient } from '../src/infrastructure/http/ApiClient'
import { ManualConnectivity } from '../src/infrastructure/device/ManualConnectivity'
import type { Child } from '../src/domain/child/Child'
import type { ChildId, GuardianId, ThreadId } from '../src/domain/shared/Ids'
import type { Command } from '../src/domain/outbox/Outbox'

const kid = 'c1' as ChildId
type Call = { m: string; path: string; body?: unknown }
const fake = (routes: Record<string, unknown>) => {
  const calls: Call[] = []
  const api = { base: 'https://api.test', call: jest.fn(async (m: string, path: string, body?: unknown) => {
    calls.push({ m, path, body })
    const k = Object.keys(routes).find((r) => `${m} ${path}`.includes(r))
    if (!k) throw new Error(`no route ${m} ${path}`)
    const v = routes[k]; if (v instanceof Error) throw v; return v
  }) } as unknown as ApiClient
  return { api, calls }
}
const clock = { now: () => new Date('2026-11-11T10:00:00Z') }

describe('pickup pass and collectors', () => {
  it('turns the server pass into a pass that expires', async () => {
    const { api, calls } = fake({ 'POST /children/c1/pickup-pass': { shortCode: '123 456', payload: 'GSP1|123456|9|sig', expiresAt: '2026-11-11T10:10:00.000Z' } })
    const p = await new HttpPickupRepository(api).issue(kid, 'g1' as GuardianId)
    expect(p).toMatchObject({ shortCode: '123 456', payload: 'GSP1|123456|9|sig' })
    expect(p.expiresAt.getTime()).toBe(Date.parse('2026-11-11T10:10:00Z'))
    expect(calls[0]!.path).toBe('/children/c1/pickup-pass')
  })
  it('lists collectors with no invented photo status, and cannot add', async () => {
    const { api } = fake({ '/collectors': [{ id: 'p1', name: 'Hawa Sesay', relationship: 'Aunt', phone: '+23277000000', isGuardian: false }] })
    const repo = new HttpCollectorRepository(api)
    const [c] = await repo.listForChild(kid)
    expect(c).toMatchObject({ name: 'Hawa Sesay', childId: kid })
    expect(c!.photoOnFile).toBeUndefined()
    await expect(repo.add()).rejects.toMatchObject({ status: 501 })
  })
})

describe('photos', () => {
  it('gives full web addresses for the signed links', async () => {
    const { api } = fake({ '/photos': { photos: [{ id: 'ph1', caption: null, takenAt: '2026-11-01T08:00:00Z', thumbUrl: '/media/child-photo/ph1/thumb?e=1&s=a', fullUrl: '/media/child-photo/ph1/full?e=1&s=b' }] } })
    const [p] = await new HttpPhotoRepository(api).listForChild(kid)
    expect(p).toMatchObject({ url: 'https://api.test/media/child-photo/ph1/full?e=1&s=b', thumbnailUrl: 'https://api.test/media/child-photo/ph1/thumb?e=1&s=a', kind: 'photo' })
    expect(p!.caption).toBeUndefined()
  })
})

describe('health and consents', () => {
  const hub = {
    consents: [{ id: 'm1', medicine: 'Amoxicillin', dose: '2.5 ml', reason: null, from: '2026-11-09', until: '2026-11-15', signedOn: null, signedBy: null }],
    incidents: [{ id: 'i1', kind: 'scrape', what: 'Fell on the yard', actionTaken: null, at: '2026-11-10T09:00:00Z', acknowledgedAt: null, staffName: 'Hawa Sesay' }],
    doses: [{ id: 'd1', medicine: 'Amoxicillin 2.5 ml', day: '2026-11-10', at: '08:30:00', consentId: 'm1' }],
  }
  const child = { id: kid, allergies: [] } as unknown as Child
  it('maps the server record, filling only what is honestly unknown', async () => {
    const { api, calls } = fake({ 'GET /children/c1/health': hub })
    const repo = new HttpHealthRepository(api)
    const [c] = await repo.consents(kid)
    const [i] = await repo.incidents(kid)
    const [d] = await repo.doses(kid)
    expect(c).toMatchObject({ medicine: 'Amoxicillin', signedAt: undefined })
    expect(i).toMatchObject({ kind: 'other' }); expect(i!.severity).toBeUndefined() // an unknown kind is "other", never a guess
    expect(d!.witnessedBy).toBeUndefined()
    expect(await repo.immunisations()).toEqual([])
    expect(await repo.todaysCheck()).toBeNull()
    expect(calls.filter((x) => x.m === 'GET')).toHaveLength(1) // three lists, one call
  })
  it('counts what needs the parent, and signing asks again afterwards', async () => {
    const { api, calls } = fake({ 'GET /children/c1/health': hub, 'POST /children/c1/consents/m1/sign': { signed: true } })
    const repo = new HttpHealthRepository(api)
    const outbox = new Outbox({ load: async () => [], save: async () => undefined }, new ManualConnectivity(), repo, { list: async () => [], respond: async () => undefined })
    const h = await new GetHealthHub(repo, outbox, clock).execute(child)
    expect(h.attention).toBe(2) // one unread report, one medicine to sign
    await repo.sign(kid, 'm1', 'Fatmata Kamara', clock.now())
    expect(calls.find((x) => x.m === 'POST')!.body).toEqual({ name: 'Fatmata Kamara' })
    await repo.consents(kid)
    expect(calls.filter((x) => x.m === 'GET')).toHaveLength(2)
  })
})

describe('an outbox that the server refuses', () => {
  const store = () => { let saved: ReadonlyArray<Command> = []; return { load: async () => saved, save: async (q: ReadonlyArray<Command>) => { saved = q }, get: () => saved } }
  const setup = (err: Error) => {
    const { api } = fake({ 'POST /children/c1/incidents/i1/acknowledge': err, 'GET /children/c1/health': { consents: [], incidents: [{ id: 'i1', kind: 'bump', what: 'x', actionTaken: null, at: '2026-11-10T09:00:00Z', acknowledgedAt: null, staffName: 'A' }], doses: [] } })
    const s = store(), net = new ManualConnectivity()
    const repo = new HttpHealthRepository(api)
    return { repo, s, net, outbox: new Outbox(s, net, repo, { list: async () => [], respond: async () => undefined }), ack: new AcknowledgeIncident(repo, new Outbox(s, net, repo, { list: async () => [], respond: async () => undefined }), clock) }
  }
  it('tells the parent when the nursery says no, and does not queue it', async () => {
    const { ack, s } = setup(new ApiError(404, 'NOT_FOUND', 'That report was not found.'))
    const r = await ack.execute(kid, 'i1')
    expect(r).toMatchObject({ ok: false, error: { message: 'That report was not found.' } })
    expect(s.get()).toHaveLength(0)
  })
  it('keeps work for a server that is only busy', async () => {
    const { ack, s } = setup(new ApiError(503, 'BUSY', 'Busy'))
    expect(await ack.execute(kid, 'i1')).toMatchObject({ ok: true, value: 'queued' })
    expect(s.get()).toHaveLength(1)
  })
})

describe('messages', () => {
  const threads = { threads: [
    { id: 't1', kind: 'conversation', subject: 'Early pickup', lastAt: '2026-11-10T10:00:00Z', lastText: 'Fine, see you at 3', lastFrom: 'staff', lastBy: 'Hawa', unread: 1 },
    { id: 'notice:n1', kind: 'notice', subject: 'Closed Friday', lastAt: '2026-11-09T10:00:00Z', lastText: 'We are closed', lastFrom: 'staff', lastBy: 'The nursery', unread: 0 },
  ] }
  it('lists conversations and notices, notices read only', async () => {
    const { api } = fake({ '/threads': threads })
    const list = await new HttpMessageRepository(api).listThreads(kid)
    expect(list.map((t) => [t.id, !!t.readOnly, t.unread])).toEqual([['t1', false, 1], ['notice:n1', true, 0]])
    expect(list[0]!.recipient.name).toBe('The nursery')
  })
  it('puts the notice id in the address safely, and shows my own words as "You"', async () => {
    const { api, calls } = fake({ 'GET /threads/notice%3An1/messages': { messages: [{ id: 'm', at: '2026-11-09T10:00:00Z', from: 'staff', authorName: 'The nursery', text: 'We are closed', readAt: null }] }, 'POST /threads/t1/messages': { id: 'm2', at: '2026-11-11T10:00:00Z', from: 'guardian', authorName: 'Fatmata Kamara', text: 'Thanks', readAt: null } })
    const repo = new HttpMessageRepository(api)
    expect(await repo.messages('notice:n1' as ThreadId)).toHaveLength(1)
    expect(calls[0]!.path).toBe('/threads/notice%3An1/messages')
    expect((await repo.send('t1' as ThreadId, 'Thanks')).authorName).toBe('You')
  })
  it('opening a thread works even when marking it read fails', async () => {
    const { api } = fake({ '/read': new ApiError(500, 'X', 'boom') })
    await expect(new HttpMessageRepository(api).markRead('t1' as ThreadId)).resolves.toBeUndefined()
  })
  it('checks a new message before asking the server', async () => {
    const { api, calls } = fake({ 'POST /children/c1/threads': { id: 'new1' } })
    const start = new StartThread(new HttpMessageRepository(api))
    expect((await start.execute(kid, '  ', 'hello')).ok).toBe(false)
    expect((await start.execute(kid, 'Title', '  ')).ok).toBe(false)
    expect(calls).toHaveLength(0)
    expect(await start.execute(kid, ' Title ', ' hello ')).toMatchObject({ ok: true, value: 'new1' })
    expect(calls[0]!.body).toEqual({ subject: 'Title', text: 'hello' })
    expect((await new SendMessage(new HttpMessageRepository(api)).execute('t1' as ThreadId, '')).ok).toBe(false)
  })
})
