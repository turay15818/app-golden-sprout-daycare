import type { ChildId, RoomId, StaffId } from '../shared/Ids'

export type RoomStage = 'infants' | 'toddlers' | 'preschool'

export type Room = Readonly<{ id: RoomId; name: string; stage: RoomStage; ages: string }>

export type KeyCarer = Readonly<{ id: StaffId; name: string; role: string }>

export type Child = Readonly<{
  id: ChildId
  firstName: string
  lastName: string
  dateOfBirth: Date
  room: Room
  keyCarer: KeyCarer
  allergies: ReadonlyArray<string>
  photoUrl?: string
}>

export const fullName = (c: Child) => `${c.firstName} ${c.lastName}`

export const ageLabel = (c: Child, now: Date): string => {
  const months = (now.getFullYear() - c.dateOfBirth.getFullYear()) * 12 + (now.getMonth() - c.dateOfBirth.getMonth())
  if (months < 24) return `${months} months`
  const years = Math.floor(months / 12)
  const rem = months % 12
  return rem ? `${years} years ${rem} months` : `${years} years`
}

export const initials = (c: Child) => `${c.firstName[0] ?? ''}${c.lastName[0] ?? ''}`.toUpperCase()
