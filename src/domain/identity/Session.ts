import type { Result } from '../shared/Result'
import type { GuardianId } from '../shared/Ids'

export type Guardian = Readonly<{ id: GuardianId; name: string; phone: string; email: string }>
export type StaffRole = 'owner' | 'manager' | 'frontdesk' | 'teacher'
export const STAFF_ROLES: ReadonlyArray<StaffRole> = ['owner', 'manager', 'frontdesk', 'teacher']
/**
 * Who is signed in. One app serves parents and staff: `audience` says which door the account uses, `role` is set for staff only.
 * `guardian` is the signed-in person either way (for staff it carries their name and email, with no phone).
 * The tokens never reach the domain: the infrastructure keeps them in the phone's secure store.
 */
export type Session = Readonly<{ guardian: Guardian; issuedAt: Date; audience: 'parent' | 'staff'; role: StaffRole | null }>
/** One phone (or tablet) the parent is signed in on. */
export type DeviceSession = Readonly<{ id: string; device: string; lastUsedAt: Date; current: boolean }>

export type BiometricKind = 'face' | 'fingerprint' | 'none'

export interface IdentityRepository {
  signIn(email: string, password: string): Promise<Result<Session>>
  /** First password (from the invite email) and forgotten password are the same step. */
  setPassword(email: string, code: string, password: string): Promise<Result<true>>
  forgotPassword(email: string): Promise<Result<true>>
  /** The stored sign-in, if there is one and it is still good. Offline, the last known person. */
  restore(): Promise<Session | null>
  signOut(): Promise<void>
  devices(): Promise<ReadonlyArray<DeviceSession>>
  endDevice(id: string): Promise<Result<true>>
  changePassword(current: string, next: string): Promise<Result<true>>
}

/** Face ID / fingerprint in front of the stored sign-in. When on, the phone's secure store refuses to give the sign-in back without it. */
export interface BiometricLock {
  kind(): Promise<BiometricKind>
  isOn(): Promise<boolean>
  /** Only offered once per phone, right after the first sign-in. */
  shouldOffer(): Promise<boolean>
  /** "Not now": do not ask again on this phone (it stays available in Sign-in and security). */
  markOffered(): Promise<void>
  turnOn(): Promise<boolean>
  turnOff(): Promise<void>
}

/** The same rules the server enforces, so the form can say so before the round trip. The server stays the authority. */
export const passwordProblem = (password: string, email: string): string | null => {
  if (password.length < 10) return 'Use at least 10 characters.'
  const local = email.split('@')[0]?.toLowerCase() ?? ''
  if (password.toLowerCase() === email.toLowerCase() || (local.length >= 4 && password.toLowerCase().includes(local))) return 'Do not use your email in your password.'
  if (/^(.)\1+$/.test(password)) return 'Use a mix of different characters.'
  return null
}
export const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
