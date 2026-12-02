import type { EventKind } from '../../domain/calendar/CalendarEvent'
import type { CalendarEvent } from '../../domain/calendar/CalendarEvent'
import { clockTime } from '../format/format'
import type { IconName } from '../ui/Icon'

export type EventLook = { icon: IconName; label: string; tone: 'brand' | 'sun' | 'berry' | 'leaf' | 'neutral' }

export const eventLook: Record<EventKind, EventLook> = {
  activity: { icon: 'palette', label: 'Activity', tone: 'brand' },
  trip: { icon: 'map-pin', label: 'Trip', tone: 'sun' },
  celebration: { icon: 'party-popper', label: 'Celebration', tone: 'berry' },
  meeting: { icon: 'users', label: 'Meeting', tone: 'brand' },
  health: { icon: 'heart-pulse', label: 'Health', tone: 'leaf' },
  closure: { icon: 'calendar-x', label: 'Closed', tone: 'neutral' },
  photoDay: { icon: 'camera', label: 'Photo day', tone: 'sun' },
}

export const eventTime = (e: CalendarEvent) => (e.allDay ? 'All day' : `${clockTime(e.start)} – ${clockTime(e.end)}`)
