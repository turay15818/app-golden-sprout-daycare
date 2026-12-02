import { STAFF_ROLES, type BiometricKind, type DeviceSession, type IdentityRepository, type Session, type StaffRole } from '../../domain/identity/Session'
import type { GuardianId } from '../../domain/shared/Ids'
import { domainError, fail, ok, type DomainError, type Result } from '../../domain/shared/Result'
import { ApiClient, ApiError, type KeyValue, type TokenStore } from './ApiClient'

type Me = { user: { id: string; email: string; fullName: string; phone: string } }
type Login = { accessToken: string; expiresInSeconds: number; refreshToken: string; audience?: 'parent' | 'staff'; user?: { id: string; email: string; fullName: string; role: string } }
type Person = Session['guardian']
type Cached = { audience: 'parent' | 'staff'; role: StaffRole | null; person: Person }
const CACHE = 'auth.profile.v2'

const toSession = (m: Me): Session => ({ guardian: { id: m.user.id as GuardianId, name: m.user.fullName, phone: m.user.phone, email: m.user.email }, issuedAt: new Date(), audience: 'parent', role: null })
const asRole = (r: string | undefined): StaffRole | null => (STAFF_ROLES as ReadonlyArray<string>).includes(r ?? '') ? (r as StaffRole) : null
/** The server's wording is written for parents, so it is shown as is. Only "could not connect" is ours. */
export const asDomainError = (e: unknown): DomainError => e instanceof ApiError ? domainError(e.code.toLowerCase(), e.message) : domainError('unknown', 'Something went wrong. Try again.')

/** The parent app's sign-in over HTTP. Tokens go straight to the phone's secure store; only the person comes back to the app. */
export class HttpIdentityRepository implements IdentityRepository {
  constructor(private readonly api: ApiClient, private readonly store: TokenStore, private readonly cache: KeyValue, private readonly now: () => number = Date.now) {}

  private async remember(s: Session) {
    const c: Cached = { audience: s.audience, role: s.role, person: s.guardian }
    await this.cache.setItem(CACHE, JSON.stringify(c)).catch(() => undefined)
  }

  /** Staff are known from the sign-in answer and the cache; /me for them only proves the token still works. */
  private async load(staff?: Session): Promise<Session> {
    if (staff) { await this.api.call('GET', '/me'); await this.remember(staff); return staff }
    const s = toSession(await this.api.call<Me>('GET', '/me'))
    await this.remember(s)
    return s
  }

  async signIn(email: string, password: string): Promise<Result<Session>> {
    try {
      const d = await this.api.call<Login>('POST', '/auth/login', { email, password }, { auth: false, door: 'app' })
      const audience = d.audience ?? 'parent'
      this.api.setAudience(audience)
      await this.store.write({ access: d.accessToken, accessExpiresAt: this.now() + d.expiresInSeconds * 1000, refresh: d.refreshToken })
      if (audience === 'staff' && d.user) {
        const role = asRole(d.user.role)
        if (!role) return fail(domainError('unknown', 'This account cannot use the app.'))
        return ok(await this.load({ guardian: { id: d.user.id as GuardianId, name: d.user.fullName, phone: '', email: d.user.email }, issuedAt: new Date(), audience, role }))
      }
      return ok(await this.load())
    } catch (e) { return fail(asDomainError(e)) }
  }

  async setPassword(email: string, code: string, password: string): Promise<Result<true>> {
    try { await this.api.call('POST', '/auth/set-password', { email, code, password }, { auth: false }); return ok(true) } catch (e) { return fail(asDomainError(e)) }
  }
  async forgotPassword(email: string): Promise<Result<true>> {
    try { await this.api.call('POST', '/auth/forgot-password', { email }, { auth: false }); return ok(true) } catch (e) { return fail(asDomainError(e)) }
  }

  async restore(): Promise<Session | null> {
    let tokens
    try { tokens = await this.store.read() } catch { return null } // Face ID cancelled: the sign-in stays stored, the sign-in screen shows
    if (!tokens) return null
    const known: Cached | null = await this.cache.getItem(CACHE).then((v) => (v ? JSON.parse(v) : null)).catch(() => null)
    this.api.setAudience(known?.audience ?? 'parent') // the door must be right before the first call, or a staff token would knock on the parent door
    const last = known ? { guardian: known.person, issuedAt: new Date(), audience: known.audience, role: known.role } : null
    try { return await this.load(known?.audience === 'staff' ? last ?? undefined : undefined) } catch (e) {
      if (e instanceof ApiError && e.status === 0) return last // offline: open with who we last knew, so the app still works without signal
      return null
    }
  }

  async signOut(): Promise<void> {
    const t = await this.store.read().catch(() => null)
    if (t) await this.api.call('POST', '/auth/logout', { refreshToken: t.refresh }, { auth: false, door: 'app' }).catch(() => undefined) // best effort: the phone forgets either way
    await this.store.clear()
    this.api.setAudience('parent')
    await this.cache.removeItem(CACHE).catch(() => undefined)
  }

  async devices(): Promise<ReadonlyArray<DeviceSession>> {
    const rows = await this.api.call<{ id: string; device: string | null; lastUsedAt: string; current: boolean }[]>('GET', '/sessions')
    return rows.map((r) => ({ id: r.id, device: describeDevice(r.device), lastUsedAt: new Date(r.lastUsedAt), current: r.current }))
  }
  async endDevice(id: string): Promise<Result<true>> {
    try { await this.api.call('DELETE', `/sessions/${id}`); return ok(true) } catch (e) { return fail(asDomainError(e)) }
  }
  async changePassword(current: string, next: string): Promise<Result<true>> {
    try { await this.api.call('POST', '/password', { current, next }); return ok(true) } catch (e) { return fail(asDomainError(e)) }
  }
}

/** The server keeps the raw user-agent. "Dart/3.2", "okhttp/4" or "MobileAppDayCare/1 CFNetwork" mean nothing to a parent. */
export const describeDevice = (ua: string | null): string => {
  if (!ua) return 'A phone'
  if (/iphone|ios|cfnetwork|darwin/i.test(ua)) return 'iPhone or iPad'
  if (/android|okhttp/i.test(ua)) return 'Android phone'
  return 'A phone'
}
export type { BiometricKind }
