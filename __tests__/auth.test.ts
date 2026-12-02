import { ApiClient, ApiError, SessionEvents, type Tokens, type TokenStore } from '../src/infrastructure/http/ApiClient'
import { HttpIdentityRepository } from '../src/infrastructure/http/HttpIdentityRepository'
import { Account } from '../src/application/useCases'
import { InMemoryBiometricLock, InMemoryIdentityRepository } from '../src/infrastructure/inMemory/repositories'

class MemStore implements TokenStore {
  constructor(public t: Tokens | null = null) {}
  async read() { return this.t }
  async write(t: Tokens) { this.t = t }
  async clear() { this.t = null }
}
const kv = () => { const m = new Map<string, string>(); return { getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v) }, removeItem: async (k: string) => { m.delete(k) } } }
const reply = (status: number, body?: unknown) => ({ status, ok: status >= 200 && status < 300, json: async () => body }) as unknown as Response
const NOW = 1_000_000

type Route = (url: string, init: RequestInit) => Response | Promise<Response>
const fakeFetch = (route: Route) => { const calls: { url: string; auth?: string; body?: string }[] = []; const f = (async (url: string, init: RequestInit) => { calls.push({ url, auth: (init.headers as Record<string, string>).authorization, body: init.body as string | undefined }); return route(url, init) }) as unknown as typeof fetch; return { f, calls } }
const rotated = (n: number) => reply(200, { success: true, data: { accessToken: `A${n}`, expiresInSeconds: 900, refreshToken: `R${n}-`.padEnd(30, 'x') } })

describe('ApiClient', () => {
  const fresh = (): Tokens => ({ access: 'A0', accessExpiresAt: NOW + 600_000, refresh: 'R0-'.padEnd(30, 'x') })

  it('sends the access token and unwraps the envelope', async () => {
    const { f, calls } = fakeFetch(() => reply(200, { success: true, data: { hello: 1 } }))
    expect(await new ApiClient('https://x/p', new MemStore(fresh()), new SessionEvents(), f, () => NOW).call('GET', '/me')).toEqual({ hello: 1 })
    expect(calls[0]).toMatchObject({ url: 'https://x/p/me', auth: 'Bearer A0' })
  })

  it('renews an access token that is about to expire, once, even when three requests ask together', async () => {
    const store = new MemStore({ ...fresh(), accessExpiresAt: NOW + 5_000 })
    let renewals = 0
    const { f } = fakeFetch((url) => (url.endsWith('/auth/refresh') ? (renewals++, rotated(1)) : reply(200, { data: 'ok' })))
    const api = new ApiClient('https://x', store, new SessionEvents(), f, () => NOW)
    await Promise.all([api.call('GET', '/a'), api.call('GET', '/b'), api.call('GET', '/c')])
    expect(renewals).toBe(1)
    expect(store.t?.access).toBe('A1')
  })

  it('on a surprise 401 tries the refresh token once and repeats the request', async () => {
    const store = new MemStore(fresh())
    const { f, calls } = fakeFetch((url, init) => (url.endsWith('/auth/refresh') ? rotated(1) : (init.headers as Record<string, string>).authorization === 'Bearer A1' ? reply(200, { data: 'ok' }) : reply(401, { code: 'INVALID_TOKEN', message: 'Please sign in again.' })))
    expect(await new ApiClient('https://x', store, new SessionEvents(), f, () => NOW).call('GET', '/me')).toBe('ok')
    expect(calls.map((c) => c.url.replace('https://x', ''))).toEqual(['/me', '/app/auth/refresh', '/me'])
  })

  it('wipes the stored sign-in and tells the app when the refresh is refused', async () => {
    const store = new MemStore(fresh()), events = new SessionEvents(), ended = jest.fn()
    events.subscribe(ended)
    const { f } = fakeFetch((url) => (url.endsWith('/auth/refresh') ? reply(401, { code: 'REFRESH_TOKEN_REUSED', message: 'Please sign in again.' }) : reply(401, { message: 'no' })))
    await expect(new ApiClient('https://x', store, events, f, () => NOW).call('GET', '/me')).rejects.toMatchObject({ status: 401, code: 'SESSION_ENDED' })
    expect(store.t).toBeNull()
    expect(ended).toHaveBeenCalledTimes(1)
  })

  it('keeps the sign-in when the phone is simply offline', async () => {
    const store = new MemStore({ ...fresh(), accessExpiresAt: NOW - 1 }), events = new SessionEvents(), ended = jest.fn()
    events.subscribe(ended)
    const f = (async () => { throw new TypeError('Network request failed') }) as unknown as typeof fetch
    await expect(new ApiClient('https://x', store, events, f, () => NOW).call('GET', '/me')).rejects.toMatchObject({ status: 0, code: 'NETWORK' })
    expect(store.t).not.toBeNull()
    expect(ended).not.toHaveBeenCalled()
  })

  it('refuses to call a protected path with no sign-in', async () => {
    const { f, calls } = fakeFetch(() => reply(200, {}))
    await expect(new ApiClient('https://x', new MemStore(null), new SessionEvents(), f, () => NOW).call('GET', '/me')).rejects.toBeInstanceOf(ApiError)
    expect(calls).toHaveLength(0)
  })
})

describe('HttpIdentityRepository', () => {
  const me = { data: { user: { id: 'u1', email: 'f@x.sl', fullName: 'Fatmata Kamara', phone: '+23277000000' }, children: [] } }
  const setup = (route: Route) => { const store = new MemStore(), { f, calls } = fakeFetch(route), api = new ApiClient('https://x', store, new SessionEvents(), f, () => NOW); return { store, calls, repo: new HttpIdentityRepository(api, store, kv(), () => NOW) } }

  it('signs in: tokens go to the secure store, the person comes back', async () => {
    const { repo, store } = setup((url) => (url.endsWith('/auth/login') ? reply(200, { data: { accessToken: 'A', expiresInSeconds: 900, refreshToken: 'R'.repeat(30) } }) : reply(200, me)))
    const r = await repo.signIn('f@x.sl', 'pw')
    expect(r.ok && r.value.guardian.name).toBe('Fatmata Kamara')
    expect(store.t).toMatchObject({ access: 'A', refresh: 'R'.repeat(30), accessExpiresAt: NOW + 900_000 })
  })
  it('shows the server’s words for a wrong password and a locked account, stores nothing', async () => {
    const wrong = setup(() => reply(401, { code: 'INVALID_CREDENTIALS', message: 'Email or password is not right.' }))
    const a = await wrong.repo.signIn('f@x.sl', 'x')
    expect(!a.ok && a.error.message).toBe('Email or password is not right.')
    expect(wrong.store.t).toBeNull()
    const locked = setup(() => reply(423, { code: 'ACCOUNT_LOCKED', message: 'Too many wrong passwords. Try again in 15 minutes.' }))
    const b = await locked.repo.signIn('f@x.sl', 'x')
    expect(!b.ok && b.error.code).toBe('account_locked')
  })
  it('restore() is null with nothing stored, and opens offline with the last known person', async () => {
    const empty = setup(() => reply(500)); expect(await empty.repo.restore()).toBeNull()
    const { repo, store } = setup((url) => { if (url.endsWith('/auth/login')) return reply(200, { data: { accessToken: 'A', expiresInSeconds: 900, refreshToken: 'R'.repeat(30) } }); if (url.endsWith('/me') && store.t?.access === 'A' && flaky) throw new TypeError('offline'); return reply(200, me) })
    let flaky = false
    await repo.signIn('f@x.sl', 'pw'); flaky = true
    expect((await repo.restore())?.guardian.email).toBe('f@x.sl')
  })
  it('sign-out forgets the phone even if the server cannot be reached', async () => {
    const { repo, store } = setup((url) => { if (url.endsWith('/auth/login')) return reply(200, { data: { accessToken: 'A', expiresInSeconds: 900, refreshToken: 'R'.repeat(30) } }); if (url.endsWith('/auth/logout')) throw new TypeError('offline'); return reply(200, me) })
    await repo.signIn('f@x.sl', 'pw'); await repo.signOut()
    expect(store.t).toBeNull()
    expect(await repo.restore()).toBeNull()
  })
})

describe('Account', () => {
  const account = new Account(new InMemoryIdentityRepository(), new InMemoryBiometricLock())
  it('checks the new password before asking the server', async () => {
    expect((await account.changePassword('f@x.sl', '', 'a long passphrase', 'a long passphrase')).ok).toBe(false)
    expect((await account.changePassword('f@x.sl', 'old', 'short', 'short')).ok).toBe(false)
    expect((await account.changePassword('f@x.sl', 'old', 'a long passphrase', 'another long one')).ok).toBe(false)
    expect((await account.changePassword('f@x.sl', 'old', 'a long passphrase', 'a long passphrase')).ok).toBe(true)
  })
  it('turns the lock on and off', async () => {
    expect((await account.biometric()).on).toBe(false)
    await account.setBiometric(true); expect((await account.biometric()).on).toBe(true)
    await account.setBiometric(false); expect((await account.biometric()).on).toBe(false)
  })
})
