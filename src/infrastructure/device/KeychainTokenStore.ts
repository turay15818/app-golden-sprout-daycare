import * as Keychain from 'react-native-keychain'
import type { KeyValue, Tokens, TokenStore } from '../http/ApiClient'

const SERVICE = 'gs.parent.session'
export const BIOMETRIC_FLAG = 'auth.biometric.on'

/**
 * The sign-in lives in the iOS Keychain / Android Keystore, never in AsyncStorage. With the lock on, the Keychain itself asks for Face ID or
 * a fingerprint before it hands the sign-in over, so there is nothing for an attacker to bypass in app code. It is read from the Keychain once
 * per app start and kept in memory after that, so the prompt does not appear on every request.
 */
export class KeychainTokenStore implements TokenStore {
  private cache: Tokens | null | undefined

  constructor(private readonly flags: KeyValue) {}

  private async options(on?: boolean): Promise<Keychain.SetOptions> {
    const lock = on ?? (await this.flags.getItem(BIOMETRIC_FLAG)) === '1'
    return lock
      ? { service: SERVICE, accessible: Keychain.ACCESSIBLE.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY, accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET }
      : { service: SERVICE, accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY }
  }

  async read(): Promise<Tokens | null> {
    if (this.cache !== undefined) return this.cache
    const r = await Keychain.getGenericPassword({ service: SERVICE, authenticationPrompt: { title: 'Unlock Golden Sprout' } }) // throws if the person cancels: not cached, asked again next time
    this.cache = r ? (JSON.parse(r.password) as Tokens) : null
    return this.cache
  }
  async write(t: Tokens): Promise<void> { this.cache = t; await Keychain.setGenericPassword('parent', JSON.stringify(t), await this.options()) }
  async clear(): Promise<void> { this.cache = null; await Keychain.resetGenericPassword({ service: SERVICE }) }

  /** Stores the same sign-in again, behind (or without) the biometric lock. Needs the sign-in to be loaded already. */
  async protect(on: boolean): Promise<void> {
    const t = this.cache
    if (!t) throw new Error('Not signed in')
    await Keychain.setGenericPassword('parent', JSON.stringify(t), await this.options(on))
  }
  /** Proves the lock works on this phone (enrolled finger or face) by reading the item back, which makes the Keychain ask. */
  async verifyLock(): Promise<boolean> {
    const r = await Keychain.getGenericPassword({ service: SERVICE, authenticationPrompt: { title: 'Confirm to turn on the lock' } })
    return r !== false
  }
}
