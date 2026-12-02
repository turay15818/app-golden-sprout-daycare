import type { DailySheet, Mood, SheetEntry } from '../../domain/dailySheet/DailySheet'
import type { DailySheetRepository } from '../../domain/dailySheet/DailySheetRepository'
import type { ChildId, StaffId } from '../../domain/shared/Ids'
import { ApiClient } from './ApiClient'

type Entry = { kind: string; at: string; detail: string; amount: number | null }
type Sheet = { day: string; mood: string | null; note: string | null; sentAt: string | null; entries: Entry[] }
type Row = { day: string; status: string; in: string | null; out: string | null; collectedBy: string | null }

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
// The nursery's clock is Freetown time, which is UTC all year, so "HH:MM" on a day is that instant in UTC.
const when = (day: string, hm: string) => new Date(`${day}T${hm}:00Z`)
const NO_STAFF = '' as StaffId
const moodOf = (m: string | null): Mood | null => (m === 'happy' || m === 'calm' || m === 'tired' ? m : m === 'upset' ? 'unsettled' : null)
const ateOf = (n: number | null) => (n === 3 ? 'all' : n === 2 ? 'most' : n === 0 ? 'none' : 'some') as 'all' | 'most' | 'some' | 'none'
const mealOf = (hm: string, text: string) => (/bottle|milk|formula/i.test(text) ? 'bottle' : hm < '10:00' ? 'breakfast' : hm < '14:30' ? 'lunch' : 'snack') as 'breakfast' | 'snack' | 'lunch' | 'bottle'

/**
 * One day of a child as the parent sees it: the room's sent sheet plus the register (arrival, departure).
 * The server only returns sheets staff have sent, so a day shows its arrival first and the rest once the room team sends the update.
 * shortcut: the server has fewer entry kinds than the app (no meal drinks, outdoor, toilet or medicine consent), so those map to the nearest one
 * (drink -> snack, outdoor -> activity, toilet -> nappy, medicine -> a plain note, because the server does not tell us a consent was signed).
 */
export class HttpDailySheetRepository implements DailySheetRepository {
  constructor(private readonly api: ApiClient) {}

  async forDate(childId: ChildId, date: Date): Promise<DailySheet | null> {
    const day = ymd(date), q = `?from=${day}&to=${day}`
    const [s, a] = await Promise.all([
      this.api.call<{ sheets: Sheet[] }>('GET', `/children/${childId}/sheets${q}`),
      this.api.call<{ rows: Row[] }>('GET', `/children/${childId}/attendance${q}`),
    ])
    const sheet = s.sheets.find((x) => x.day === day) ?? null
    const row = a.rows.find((x) => x.day === day && x.status === 'present') ?? null
    if (!sheet && !row) return null
    const out: SheetEntry[] = []
    if (row?.in) out.push({ kind: 'arrival', at: when(day, row.in), by: NO_STAFF, mood: moodOf(sheet?.mood ?? null), note: sheet?.note ?? undefined })
    for (const e of sheet?.entries ?? []) { const m = this.entry(day, e); if (m) out.push(m) }
    if (row?.out) out.push({ kind: 'departure', at: when(day, row.out), by: NO_STAFF, collectedBy: row.collectedBy || 'a registered adult' })
    out.sort((x, y) => x.at.getTime() - y.at.getTime())
    return { childId, date, entries: out, updatedAt: out.length ? out[out.length - 1].at : date }
  }

  private entry(day: string, e: Entry): SheetEntry | null {
    const at = when(day, e.at), t = e.detail.trim()
    switch (e.kind) {
      case 'meal': return { kind: 'feed', at, by: NO_STAFF, meal: mealOf(e.at, t), what: t || 'Meal', ate: ateOf(e.amount) }
      case 'drink': return { kind: 'feed', at, by: NO_STAFF, meal: /bottle|milk|formula/i.test(t) ? 'bottle' : 'snack', what: t || 'Drink', ate: ateOf(e.amount) }
      case 'nap': return e.amount ? { kind: 'nap', at, by: NO_STAFF, endedAt: new Date(at.getTime() + e.amount * 60000) } : { kind: 'note', at, by: NO_STAFF, text: t || 'Had a nap' }
      case 'nappy': case 'toilet': return { kind: 'nappy', at, by: NO_STAFF, state: /soil|poo|dirty/i.test(t) ? 'soiled' : /dry/i.test(t) ? 'dry' : 'wet' }
      case 'activity': return { kind: 'activity', at, by: NO_STAFF, title: t || 'Activity' }
      case 'outdoor': return { kind: 'activity', at, by: NO_STAFF, title: 'Outdoor play', detail: t || undefined }
      case 'medicine': return { kind: 'note', at, by: NO_STAFF, text: t ? `Medicine: ${t}` : 'Medicine given' }
      case 'note': return { kind: 'note', at, by: NO_STAFF, text: t }
      default: return null
    }
  }

  // The week/history views are not on the server yet; only "today" is used by the app.
  async recentDates(_childId: ChildId, limit: number) { return Array.from({ length: limit }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return d }) }
}
