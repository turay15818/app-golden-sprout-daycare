import { Platform } from 'react-native'
import { ApiClient } from '../http/ApiClient'

type Messaging = { (): { requestPermission(): Promise<number>; getToken(): Promise<string>; onTokenRefresh(cb: (t: string) => void): () => void; deleteToken(): Promise<void> } }

/**
 * Asks the phone for a push address and gives it to the nursery's server, so alerts reach the parent with the app closed.
 * It needs the Firebase packages and files described in docs/PUSH.md. Until those are added it does nothing, and the in-app alerts list still works.
 */
export class PushRegistration {
  private token: string | null = null
  constructor(private readonly api: ApiClient) {}

  private messaging(): Messaging | null {
    try { return require('@react-native-firebase/messaging').default as Messaging } catch { return null }
  }

  async register(): Promise<void> {
    const m = this.messaging()
    if (!m) return
    try {
      const status = await m().requestPermission()
      if (status !== 1 && status !== 2) return // 1 = allowed, 2 = provisional; anything else = the parent said no
      const send = async (token: string) => { this.token = token; await this.api.call('POST', '/devices', { token, platform: Platform.OS === 'ios' ? 'ios' : 'android' }) }
      await send(await m().getToken())
      m().onTokenRefresh((t) => { void send(t).catch(() => undefined) })
    } catch { /* push is a bonus: never block sign-in */ }
  }

  async unregister(): Promise<void> {
    if (!this.token) return
    try { await this.api.call('POST', '/devices/remove', { token: this.token }) } catch { /* the server drops dead addresses by itself */ }
    this.token = null
  }
}
