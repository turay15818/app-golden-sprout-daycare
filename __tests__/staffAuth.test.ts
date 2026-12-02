import { ApiClient, SessionEvents, type Tokens, type TokenStore } from '../src/infrastructure/http/ApiClient'
import { HttpIdentityRepository } from '../src/infrastructure/http/HttpIdentityRepository'

class MemStore implements TokenStore {
  constructor(public t: Tokens | null = null) {}
  async read() { return this.t }
  async write(t: Tokens) { this.t = t }
  async clear() { this.t = null }
}
const kv = () => { const m = new Map<string, string>(); return { getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v) }, removeItem: async (k: string) => { m.delete(k) } } }
const reply = (status: number, body?: unknown) => ({ status, ok: status >= 200 && status < 300, json: async () => body }) as unknown as Response
const NOW = 1_000_000
const BASE = 'https://api.test/api/v1/web/parent'
const ROOT = 'https://api.test/api/v1/web'

type Call = { url: string; body?: string; auth?: string }
const setup = (route: (url: string, c: Call) => Response, tokens: Tokens | null = null, cache = kv()) => {
  const calls: Call[] = []
  const f = (async (url: string, init: RequestInit) => { const c = { url, body: init.body as string | undefined, auth: (init.headers as Record<string, string>)?.authorization }; calls.push(c); return route(url, c) }) as unknown as typeof fetch
  const store = new MemStore(tokens)
  const api = new ApiClient(BASE, store, new SessionEvents(), f, () => NOW)
  return { calls, store, api, cache, repo: new HttpIdentityRepository(api, store, cache, () => NOW) }
}
const staffLogin = { data: { accessToken: 'S1', expiresInSeconds: 900, refreshToken: 'SR'.padEnd(30, 'x'), audience: 'staff', user: { id: 's1', email: 'owner@school.sl', fullName: 'Aminata Bangura', role: 'owner' } } }
const parentLogin = { data: { accessToken: 'P1', expiresInSeconds: 900, refreshToken: 'PR'.padEnd(30, 'x'), audience: 'parent' } }
const me = { data: { user: { id: 'g1', email: 'f@x.sl', fullName: 'Fatmata Kamara', phone: '+23277000000' }, children: [] } }

describe('one sign-in for parents and staff', () => {
  it('signs staff in at /app and then talks to the staff door', async () => {
    const { repo, calls, api } = setup((url) => (url.endsWith('/app/auth/login') ? reply(200, staffLogin) : reply(200, { data: { id: 's1', email: 'owner@school.sl', role: 'owner' } })))
    const r = await repo.signIn('owner@school.sl', 'pw')
    expect(r.ok && r.value).toMatchObject({ audience: 'staff', role: 'owner', guardian: { name: 'Aminata Bangura' } })
    expect(calls[0].url).toBe(`${ROOT}/app/auth/login`)
    expect(calls[1].url).toBe(`${ROOT}/staff/me`)
    expect(api.base).toBe(`${ROOT}/staff`)
  })

  it('signs a parent in and keeps the parent door', async () => {
    const { repo, calls, api } = setup((url) => (url.endsWith('/app/auth/login') ? reply(200, parentLogin) : reply(200, me)))
    const r = await repo.signIn('f@x.sl', 'pw')
    expect(r.ok && r.value).toMatchObject({ audience: 'parent', role: null })
    expect(calls[1].url).toBe(`${BASE}/me`)
    expect(api.base).toBe(BASE)
  })

  it('refreshes a staff token at /app with its audience, then repeats the call on the staff door', async () => {
    const t: Tokens = { access: 'old', accessExpiresAt: NOW - 1, refresh: 'SR'.padEnd(30, 'x') }
    const { api, calls, store } = setup((url) => (url.endsWith('/app/auth/refresh') ? reply(200, { data: { accessToken: 'S2', expiresInSeconds: 900, refreshToken: 'SR2'.padEnd(30, 'x') } }) : reply(200, { data: 'ok' })), t)
    api.setAudience('staff')
    expect(await api.call('GET', '/ops/children')).toBe('ok')
    expect(calls[0].url).toBe(`${ROOT}/app/auth/refresh`)
    expect(JSON.parse(calls[0].body!)).toMatchObject({ audience: 'staff' })
    expect(calls[1]).toMatchObject({ url: `${ROOT}/staff/ops/children`, auth: 'Bearer S2' })
    expect(store.t?.access).toBe('S2')
  })

  it('wipes the sign-in when a staff refresh is refused', async () => {
    const t: Tokens = { access: 'old', accessExpiresAt: NOW - 1, refresh: 'SR'.padEnd(30, 'x') }
    const { api, store } = setup(() => reply(401, { code: 'REFRESH_TOKEN_REUSED', message: 'Please sign in again.' }), t)
    api.setAudience('staff')
    await expect(api.call('GET', '/ops/children')).rejects.toMatchObject({ code: 'SESSION_ENDED' })
    expect(store.t).toBeNull()
  })

  it('restores a staff session on the staff door, and offline from the cache', async () => {
    const cache = kv()
    const first = setup((url) => (url.endsWith('/app/auth/login') ? reply(200, staffLogin) : reply(200, { data: {} })), null, cache)
    await first.repo.signIn('owner@school.sl', 'pw')
    // a fresh app launch: new client (parent by default), same secure store and cache; the network is down
    const store = first.store
    const f = (async () => { throw new TypeError('offline') }) as unknown as typeof fetch
    const api = new ApiClient(BASE, store, new SessionEvents(), f, () => NOW)
    const s = await new HttpIdentityRepository(api, store, cache, () => NOW).restore()
    expect(s).toMatchObject({ audience: 'staff', role: 'owner' })
    expect(api.base).toBe(`${ROOT}/staff`)
  })

  it('sign-out returns the client to the parent door', async () => {
    const { repo, api } = setup((url) => (url.endsWith('/app/auth/login') ? reply(200, staffLogin) : reply(200, { data: {} })))
    await repo.signIn('owner@school.sl', 'pw')
    await repo.signOut()
    expect(api.base).toBe(BASE)
  })
})

describe('sending a file', () => {
  it('goes as a form, not as JSON, with the staff token on the staff door', async () => {
    const t: Tokens = { access: 'A', accessExpiresAt: NOW + 60_000, refresh: 'R'.padEnd(30, 'x') }
    const seen: { url: string; ct?: string; body: unknown }[] = []
    const f = (async (url: string, init: RequestInit) => { seen.push({ url, ct: (init.headers as Record<string, string>)['content-type'], body: init.body }); return reply(201, { data: { id: 'p1' } }) }) as unknown as typeof fetch
    const api = new ApiClient(BASE, new MemStore(t), new SessionEvents(), f, () => NOW)
    api.setAudience('staff')
    const form = new FormData(); form.append('file', 'x')
    expect(await api.call('POST', '/ops/children/c1/photos', form)).toEqual({ id: 'p1' })
    expect(seen[0].url).toBe(`${ROOT}/staff/ops/children/c1/photos`)
    expect(seen[0].ct).toBeUndefined()   // the platform sets the multipart boundary itself
    expect(seen[0].body).toBe(form)
  })
})
