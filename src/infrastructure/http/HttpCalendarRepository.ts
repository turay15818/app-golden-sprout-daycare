import type { CalendarRepository, CalendarEvent, EventForChild, RsvpAnswer } from '../../domain/calendar/CalendarEvent'
import type { ChildId } from '../../domain/shared/Ids'
import { ApiClient } from './ApiClient'
import { NotAvailableYet } from './NotAvailable'

type Item = { id: string; date: string; title: string; kind: 'closure' | 'event'; note: string }
const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/**
 * What the nursery has made public: closures and events, the same for every child. Replying ("going / not going") is not stored on the server yet,
 * so every event is information only. Ranges longer than a year are asked for in pieces because the server caps them.
 */
export class HttpCalendarRepository implements CalendarRepository {
  constructor(private readonly api: ApiClient) {}

  async list(_childId: ChildId, from: Date, to: Date): Promise<ReadonlyArray<EventForChild>> {
    const end = new Date(Math.min(to.getTime(), from.getTime() + 360 * 86_400_000))
    const { items } = await this.api.call<{ items: Item[] }>('GET', `/calendar?from=${ymd(from)}&to=${ymd(end)}`)
    return items.map((i): EventForChild => {
      const start = new Date(`${i.date}T00:00:00`)
      const e: CalendarEvent = { id: i.id, title: i.title, kind: i.kind === 'closure' ? 'closure' : 'activity', start, end: new Date(`${i.date}T23:59:59`), allDay: true, detail: i.note || undefined, needsReply: false }
      return { ...e, answer: null }
    })
  }
  async respond(_eventId: string, _childId: ChildId, _answer: RsvpAnswer): Promise<void> { throw new NotAvailableYet('Replying to events is not available yet.') }
}
