import type { DailySheet } from './DailySheet'
import type { ChildId } from '../shared/Ids'

export interface DailySheetRepository {
  forDate(childId: ChildId, date: Date): Promise<DailySheet | null>
  recentDates(childId: ChildId, limit: number): Promise<ReadonlyArray<Date>>
}
