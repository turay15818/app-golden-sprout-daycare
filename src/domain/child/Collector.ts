import type { ChildId } from '../shared/Ids'

// An adult allowed to collect a child. The password is spoken at the door for first-time collectors.
export type Collector = Readonly<{
  id: string
  childId: ChildId
  name: string
  relationship: string
  phone: string
  photoOnFile?: boolean // unknown when the server does not hold it
  password?: string
}>

export interface CollectorRepository {
  listForChild(childId: ChildId): Promise<ReadonlyArray<Collector>>
  add(collector: Omit<Collector, 'id'>): Promise<Collector>
}
