import type { ChildId } from '../shared/Ids'

export type Allergen = 'peanuts' | 'milk' | 'eggs' | 'fish' | 'gluten' | 'soy'

export type MenuItem = Readonly<{ meal: 'breakfast' | 'snack' | 'lunch'; name: string; allergens: ReadonlyArray<Allergen> }>
export type MenuDay = Readonly<{ date: Date; items: ReadonlyArray<MenuItem> }>

// One day of a child's routine, already boiled down by the room team's records.
export type DayRoutine = Readonly<{ date: Date; napMinutes: number; ate: number /* 0 none .. 3 all, average across meals */; present: boolean }>

export interface InsightsRepository {
  weekMenu(from: Date): Promise<ReadonlyArray<MenuDay>>
  routine(childId: ChildId, days: number, until: Date): Promise<ReadonlyArray<DayRoutine>>
}

// Matches free-text allergies ("Peanuts", "tree nuts") against the allergens the kitchen tags.
export const clashes = (item: MenuItem, allergies: ReadonlyArray<string>): ReadonlyArray<Allergen> =>
  item.allergens.filter((a) => allergies.some((x) => x.toLowerCase().includes(a.replace(/s$/, ''))))

export type Trend = Readonly<{ kind: 'nap' | 'eating'; message: string }>

const mean = (xs: ReadonlyArray<number>) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

// A gentle heads-up when the last 3 present days differ clearly from the 4 before. Never a diagnosis.
export function detectTrends(days: ReadonlyArray<DayRoutine>): ReadonlyArray<Trend> {
  const here = days.filter((d) => d.present)
  if (here.length < 6) return []
  const recent = here.slice(-3)
  const before = here.slice(-7, -3)
  const out: Trend[] = []
  const napBefore = mean(before.map((d) => d.napMinutes)), napNow = mean(recent.map((d) => d.napMinutes))
  if (napBefore > 0 && napNow <= napBefore * 0.75) out.push({ kind: 'nap', message: `Naps have been shorter lately (about ${Math.round(napNow)} min, down from ${Math.round(napBefore)}).` })
  if (napBefore > 0 && napNow >= napBefore * 1.3) out.push({ kind: 'nap', message: `Naps have been longer lately (about ${Math.round(napNow)} min, up from ${Math.round(napBefore)}).` })
  const eatBefore = mean(before.map((d) => d.ate)), eatNow = mean(recent.map((d) => d.ate))
  if (eatBefore > 0 && eatNow <= eatBefore - 0.5) out.push({ kind: 'eating', message: 'Appetite has dipped over the last few days. Worth a chat with the room team if it continues.' })
  return out
}
