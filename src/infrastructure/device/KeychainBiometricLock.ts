import * as Keychain from 'react-native-keychain'
import type { BiometricKind, BiometricLock } from '../../domain/identity/Session'
import type { KeyValue } from '../http/ApiClient'
import { BIOMETRIC_FLAG, type KeychainTokenStore } from './KeychainTokenStore'

const OFFERED = 'auth.biometric.offered'

export class KeychainBiometricLock implements BiometricLock {
  constructor(private readonly store: KeychainTokenStore, private readonly flags: KeyValue) {}

  async kind(): Promise<BiometricKind> {
    const t = await Keychain.getSupportedBiometryType().catch(() => null)
    return !t ? 'none' : t === Keychain.BIOMETRY_TYPE.FACE_ID || t === Keychain.BIOMETRY_TYPE.FACE || t === Keychain.BIOMETRY_TYPE.OPTIC_ID ? 'face' : 'fingerprint'
  }
  async isOn() { return (await this.flags.getItem(BIOMETRIC_FLAG).catch(() => null)) === '1' }
  async shouldOffer() { return (await this.kind()) !== 'none' && !(await this.isOn()) && (await this.flags.getItem(OFFERED).catch(() => null)) !== '1' }

  async markOffered() { await this.flags.setItem(OFFERED, '1').catch(() => undefined) }
  async turnOn(): Promise<boolean> {
    await this.markOffered()
    try {
      await this.flags.setItem(BIOMETRIC_FLAG, '1')
      await this.store.protect(true)
      if (await this.store.verifyLock()) return true
    } catch { /* fall through to undo */ }
    await this.undo()
    return false
  }
  async turnOff(): Promise<void> {
    await this.flags.removeItem(BIOMETRIC_FLAG)
    await this.store.protect(false).catch(() => undefined)
  }
  private async undo() { await this.flags.removeItem(BIOMETRIC_FLAG); await this.store.protect(false).catch(() => undefined) }
}
