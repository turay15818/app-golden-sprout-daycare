import type { DailySheet, SheetEntry } from '../../domain/dailySheet/DailySheet'
import type { IconName } from '../ui/Icon'
import { clockTime, duration } from '../format/format'

export type EntryView = { key: string; icon: IconName; tone: 'brand' | 'sun' | 'leaf' | 'berry' | 'neutral'; title: string; detail?: string; time: string }

const ate = { all: 'Ate everything', most: 'Ate most of it', some: 'Ate a little', none: 'Did not eat' } as const
const meal = { breakfast: 'Breakfast', snack: 'Snack', lunch: 'Lunch', bottle: 'Bottle' } as const

export function describeEntry(e: SheetEntry, i: number, now: Date): EntryView {
  const key = `${e.kind}-${i}`
  const time = clockTime(e.at)
  switch (e.kind) {
    case 'arrival': return { key, icon: 'log-in', tone: 'brand', title: 'Arrived', detail: e.note, time }
    case 'feed': return { key, icon: 'utensils', tone: 'sun', title: `${meal[e.meal]} · ${e.what}`, detail: ate[e.ate], time }
    case 'nap': {
      const mins = Math.round(((e.endedAt ?? now).getTime() - e.at.getTime()) / 60000)
      return { key, icon: 'moon', tone: 'brand', title: e.endedAt ? 'Nap' : 'Asleep now', detail: e.endedAt ? `Slept ${duration(mins)}` : `${duration(mins)} so far`, time }
    }
    case 'nappy': return { key, icon: 'baby', tone: 'neutral', title: 'Nappy change', detail: e.state === 'dry' ? 'Dry' : e.state === 'wet' ? 'Wet' : 'Soiled', time }
    case 'activity': return { key, icon: 'palette', tone: 'leaf', title: e.title, detail: e.detail, time }
    case 'medicine': return { key, icon: 'pill', tone: 'berry', title: `${e.name} · ${e.dose}`, detail: e.consentSigned ? 'Given with your signed consent' : 'Consent needed', time }
    case 'note': return { key, icon: 'sticky-note', tone: 'neutral', title: 'Note from the room', detail: e.text, time }
    case 'departure': return { key, icon: 'log-out', tone: 'brand', title: 'Went home', detail: `Collected by ${e.collectedBy}`, time }
  }
}

export type SheetSummary = { meals: number; sleepMinutes: number; nappies: number }

export function summarise(sheet: DailySheet | null, now: Date): SheetSummary {
  if (!sheet) return { meals: 0, sleepMinutes: 0, nappies: 0 }
  let meals = 0, sleep = 0, nappies = 0
  for (const e of sheet.entries) {
    if (e.kind === 'feed' && e.ate !== 'none') meals += 1
    if (e.kind === 'nappy') nappies += 1
    if (e.kind === 'nap') sleep += Math.max(0, Math.round(((e.endedAt ?? now).getTime() - e.at.getTime()) / 60000))
  }
  return { meals, sleepMinutes: sleep, nappies }
}
