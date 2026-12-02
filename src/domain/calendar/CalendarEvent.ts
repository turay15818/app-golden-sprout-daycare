import type { ChildId } from '../shared/Ids'
import type { Money } from '../billing/Money'

export type EventKind = 'activity' | 'trip' | 'celebration' | 'meeting' | 'health' | 'closure' | 'photoDay'
export type RsvpAnswer = 'going' | 'not_going'

export type CalendarEvent = Readonly<{
  id: string
  title: string
  kind: EventKind
  start: Date
  end: Date
  allDay: boolean
  where?: string
  detail?: string
  bring?: ReadonlyArray<string>
  cost?: Money
  // Trips and meetings need an answer from the parent by a date; everything else is information only.
  needsReply: boolean
  replyBy?: Date
}>

export type EventForChild = CalendarEvent & Readonly<{ answer: RsvpAnswer | null }>

export interface CalendarRepository {
  list(childId: ChildId, from: Date, to: Date): Promise<ReadonlyArray<EventForChild>>
  respond(eventId: string, childId: ChildId, answer: RsvpAnswer): Promise<void>
}

export const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`

export const occursOn = (e: CalendarEvent, day: Date) => {
  const start = new Date(e.start.getFullYear(), e.start.getMonth(), e.start.getDate()).getTime()
  const end = new Date(e.end.getFullYear(), e.end.getMonth(), e.end.getDate()).getTime()
  const t = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime()
  return t >= start && t <= end
}

export const awaitingReply = (e: EventForChild, now: Date) => e.needsReply && e.answer === null && e.end.getTime() >= now.getTime()
