import type { ChildId, GuardianId } from '../shared/Ids'

// A short-lived pass shown at the door. The server signs it; staff verify the signature, not the app.
export type PickupPass = Readonly<{ childId: ChildId; payload: string; shortCode: string; expiresAt: Date }>

export interface PickupRepository {
  issue(childId: ChildId, guardianId: GuardianId): Promise<PickupPass>
}
