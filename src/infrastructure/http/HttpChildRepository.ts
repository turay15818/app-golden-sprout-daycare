import type { Child, RoomStage } from '../../domain/child/Child'
import type { ChildRepository } from '../../domain/child/ChildRepository'
import type { ChildId, RoomId, StaffId } from '../../domain/shared/Ids'
import { ApiClient } from './ApiClient'

type Row = { id: string; firstName: string; lastName: string; dob: string; roomName: string | null; allergies: string[] }
const stageOf = (room: string | null): RoomStage => (/infant|baby/i.test(room ?? '') ? 'infants' : /toddler/i.test(room ?? '') ? 'toddlers' : 'preschool')

/**
 * The parent's own children, as the server sees them (guardian links, not a list the app picks).
 * shortcut: the API has no key carer or room age range yet, so those show neutral wording; add them to /parent/me when the app needs them.
 */
export class HttpChildRepository implements ChildRepository {
  private cache: ReadonlyArray<Child> = []
  constructor(private readonly api: ApiClient) {}

  async listForGuardian(): Promise<ReadonlyArray<Child>> {
    const { children } = await this.api.call<{ children: Row[] }>('GET', '/me')
    this.cache = children.map((c) => ({
      id: c.id as ChildId, firstName: c.firstName, lastName: c.lastName, dateOfBirth: new Date(`${c.dob}T12:00:00`),
      room: { id: (c.roomName ?? 'none') as RoomId, name: c.roomName ?? 'Not in a room yet', stage: stageOf(c.roomName), ages: '' },
      keyCarer: { id: '' as StaffId, name: 'Your room team', role: '' }, allergies: c.allergies,
    }))
    return this.cache
  }
  async byId(id: ChildId): Promise<Child | null> { return (this.cache.length ? this.cache : await this.listForGuardian()).find((c) => c.id === id) ?? null }
}
