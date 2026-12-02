import type { Child } from './Child'
import type { ChildId, GuardianId } from '../shared/Ids'

export interface ChildRepository {
  listForGuardian(guardianId: GuardianId): Promise<ReadonlyArray<Child>>
  byId(id: ChildId): Promise<Child | null>
}
