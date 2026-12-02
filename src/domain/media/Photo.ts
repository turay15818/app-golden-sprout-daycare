import type { ChildId, PhotoId, StaffId } from '../shared/Ids'

// A photo is visible only to the guardians of the children tagged in it (consent scope).
export type Photo = Readonly<{
  id: PhotoId
  takenAt: Date
  by: StaffId
  caption?: string
  children: ReadonlyArray<ChildId>
  kind: 'photo' | 'video'
  url: string
  thumbnailUrl: string
  tone: string // placeholder colour until real media exists
}>

export interface PhotoRepository {
  listForChild(childId: ChildId, limit?: number): Promise<ReadonlyArray<Photo>>
}
