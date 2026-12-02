import type { PickupPass, PickupRepository } from '../../domain/pickup/PickupPass'
import type { ChildId, GuardianId } from '../../domain/shared/Ids'
import { ApiClient } from './ApiClient'

type Row = { shortCode: string; payload: string; expiresAt: string }

/** The pass is made by the server: a signed, ten-minute wrapper around the adult's own six-digit code. The guardian is whoever is signed in. */
export class HttpPickupRepository implements PickupRepository {
  constructor(private readonly api: ApiClient) {}
  async issue(childId: ChildId, _guardianId: GuardianId): Promise<PickupPass> {
    const r = await this.api.call<Row>('POST', `/children/${childId}/pickup-pass`)
    return { childId, shortCode: r.shortCode, payload: r.payload, expiresAt: new Date(r.expiresAt) }
  }
}
