import type { ChildId } from '../shared/Ids'

export type AbsenceReason = 'illness' | 'family' | 'travel' | 'religious' | 'other'

export type AbsenceNotice = Readonly<{
  id: string
  childId: ChildId
  from: Date
  to: Date
  reason: AbsenceReason
  note?: string
  status: 'sent' | 'acknowledged'
}>

export interface AbsenceNoticeRepository {
  submit(notice: Omit<AbsenceNotice, 'id' | 'status'>): Promise<AbsenceNotice>
  listForChild(childId: ChildId): Promise<ReadonlyArray<AbsenceNotice>>
}
