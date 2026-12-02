export type Tokens = Readonly<{ access: string; accessExpiresAt: number; refresh: string }>
export interface TokenStore { read(): Promise<Tokens | null>; write(t: Tokens): Promise<void>; clear(): Promise<void> }
export interface KeyValue { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<unknown>; removeItem(k: string): Promise<unknown> }

/** status 0 means the phone could not reach the server at all. */
export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message) }
}

/** Tells the app the stored sign-in is no longer good (ended from another phone, switched off by staff, or expired). */
export class SessionEvents {
  private listeners = new Set<() => void>()
  subscribe(cb: () => void) { this.listeners.add(cb); return () => { this.listeners.delete(cb) } }
  emit() { this.listeners.forEach((cb) => cb()) }
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
/** base64url to a binary string, without relying on atob being present. */
function b64(v: string): string {
  const s = v.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '')
  let out = '', bits = 0, acc = 0
  for (const ch of s) { const i = B64.indexOf(ch); if (i < 0) continue; acc = (acc << 6) | i; bits += 6; if (bits >= 8) { bits -= 8; out += String.fromCharCode((acc >> bits) & 0xff) } }
  return out
}

const SKEW_MS = 30_000
const TIMEOUT_MS = 20_000

/**
 * fetch with the parent's sign-in attached. The access token lives 15 minutes; this renews it a little early, and once more if the server
 * still says 401. Renewing is single-flight: three screens asking at once share one refresh, because a refresh token works only once
 * (using it twice looks like theft to the server and ends the sign-in). If the refresh is refused the stored sign-in is wiped and
 * `SessionEvents` fires. If the phone is simply offline nothing is wiped.
 */
export class ApiClient {
  private refreshing: Promise<Tokens | null> | null = null

  /** Which door the signed-in account uses. The one sign-in and the refresh are always at /app; everything else is at /parent or /staff. */
  private audience: 'parent' | 'staff' = 'parent'

  constructor(
    private readonly parentBase: string,
    private readonly store: TokenStore,
    readonly events: SessionEvents = new SessionEvents(),
    private readonly doFetch: typeof fetch = (...a) => fetch(...a),
    private readonly now: () => number = Date.now,
  ) {}

  /** Who is signed in, read from the access token's subject (only used to label saved work, never to decide access). */
  async userId(): Promise<string | null> {
    const t = await this.store.read()
    try { return t ? (JSON.parse(decodeURIComponent(escape(b64(t.access.split('.')[1] ?? '')))) as { sub?: string }).sub ?? null : null } catch { return null }
  }

  setAudience(a: 'parent' | 'staff') { this.audience = a }
  get currentAudience() { return this.audience }
  private get root() { return this.parentBase.replace(/\/parent$/, '') }
  /** Where this account's routes live: the parent's own door, or the staff door. */
  get base() { return this.audience === 'staff' ? `${this.root}/staff` : this.parentBase }

  async call<T = unknown>(method: string, path: string, body?: unknown, o: { auth?: boolean; door?: 'app' } = {}): Promise<T> {
    const base = o.door === 'app' ? `${this.root}/app` : this.base
    const auth = o.auth ?? true
    let tokens = auth ? await this.store.read() : null
    if (auth && !tokens) throw new ApiError(401, 'NO_SESSION', 'Please sign in.')
    if (tokens && tokens.accessExpiresAt - this.now() < SKEW_MS) tokens = await this.renew(tokens.refresh)
    if (auth && !tokens) throw new ApiError(401, 'SESSION_ENDED', 'Please sign in again.')
    try {
      return await this.send<T>(method, path, body, tokens?.access, base)
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 401 || !tokens) throw e
      const next = await this.renew(tokens.refresh) // the server revoked this token early: try the refresh token once
      if (!next) throw new ApiError(401, 'SESSION_ENDED', 'Please sign in again.')
      return this.send<T>(method, path, body, next.access, base)
    }
  }

  /** A picture the phone's Image loads by itself: it cannot refresh a token, so the token is renewed here first when it is about to run out. */
  async imageSource(path: string): Promise<{ uri: string; headers: { authorization: string } } | null> {
    let t = await this.store.read()
    if (t && t.accessExpiresAt - this.now() < SKEW_MS) t = await this.renew(t.refresh)
    return t ? { uri: `${this.base}${path}`, headers: { authorization: `Bearer ${t.access}` } } : null
  }

  private renew(stale: string): Promise<Tokens | null> {
    this.refreshing ??= this.refresh(stale).finally(() => { this.refreshing = null })
    return this.refreshing
  }

  private async refresh(stale: string): Promise<Tokens | null> {
    const current = await this.store.read()
    if (current && current.refresh !== stale) return current // another caller already renewed
    if (!current) return null
    try {
      const d = await this.send<{ accessToken: string; expiresInSeconds: number; refreshToken: string }>('POST', '/auth/refresh', { refreshToken: current.refresh, audience: this.audience }, undefined, `${this.root}/app`)
      const t: Tokens = { access: d.accessToken, accessExpiresAt: this.now() + d.expiresInSeconds * 1000, refresh: d.refreshToken }
      await this.store.write(t)
      return t
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) { await this.store.clear(); this.events.emit(); return null }
      throw e // offline or a server hiccup: keep the sign-in and let the caller retry later
    }
  }

  private async send<T>(method: string, path: string, body: unknown, access: string | undefined, base: string): Promise<T> {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), TIMEOUT_MS)
    let res: Response
    try {
      res = await this.doFetch(`${base}${path}`, { method, signal: ctl.signal, headers: { ...(body instanceof FormData ? {} : { 'content-type': 'application/json' }), accept: 'application/json', ...(access ? { authorization: `Bearer ${access}` } : {}) }, body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body) })
    } catch {
      throw new ApiError(0, 'NETWORK', 'No connection. Check your internet and try again.')
    } finally { clearTimeout(timer) }
    if (res.status === 204) return undefined as T
    const json = (await res.json().catch(() => null)) as { data?: T; code?: string; message?: string } | null
    if (!res.ok) throw new ApiError(res.status, json?.code ?? 'ERROR', json?.message ?? 'Something went wrong. Try again.')
    return json?.data as T
  }
}
