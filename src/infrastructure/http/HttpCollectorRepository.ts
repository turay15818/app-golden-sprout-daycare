import type { Collector, CollectorRepository } from '../../domain/child/Collector'
import type { ChildId } from '../../domain/shared/Ids'
import { ApiClient } from './ApiClient'
import { NotAvailableYet } from './NotAvailable'

type Row = { id: string; name: string; relationship: string; phone: string }

/** The adults the nursery lets collect this child. Read only: the office keeps the list, so a parent cannot add someone from the app. */
export class HttpCollectorRepository implements CollectorRepository {
  constructor(private readonly api: ApiClient) {}
  async listForChild(childId: ChildId): Promise<ReadonlyArray<Collector>> {
    const rows = await this.api.call<Row[]>('GET', `/children/${childId}/collectors`)
    return rows.map((r) => ({ id: r.id, childId, name: r.name, relationship: r.relationship, phone: r.phone }))
  }
  async add(): Promise<Collector> { throw new NotAvailableYet('To add someone who may collect, please ask the office.') }
}
