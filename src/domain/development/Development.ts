import type { ChildId } from '../shared/Ids'

export type DevelopmentArea = 'language' | 'movement' | 'social' | 'creative' | 'selfCare' | 'thinking'
export const developmentAreas: ReadonlyArray<DevelopmentArea> = ['language', 'movement', 'social', 'creative', 'selfCare', 'thinking']

export type Milestone = Readonly<{
  id: string
  childId: ChildId
  area: DevelopmentArea
  title: string
  note?: string
  achievedAt: Date
  firstTime: boolean
  staffName: string
}>

export type WeeklyNote = Readonly<{ weekOf: Date; text: string; staffName: string }>

export interface DevelopmentRepository {
  milestones(childId: ChildId): Promise<ReadonlyArray<Milestone>>
  weeklyNote(childId: ChildId): Promise<WeeklyNote | null>
  // How many milestones the room expects this term, per area (used for the progress rings).
  termTargets(childId: ChildId): Promise<Readonly<Record<DevelopmentArea, number>>>
}
