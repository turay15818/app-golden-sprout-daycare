import type { ChildId, StaffId } from '../shared/Ids'

export type Mood = 'happy' | 'calm' | 'tired' | 'unsettled'

export type SheetEntry =
  | { kind: 'arrival'; at: Date; by: StaffId; mood: Mood | null; note?: string }
  | { kind: 'feed'; at: Date; by: StaffId; meal: 'breakfast' | 'snack' | 'lunch' | 'bottle'; what: string; ate: 'all' | 'most' | 'some' | 'none' }
  | { kind: 'nap'; at: Date; by: StaffId; endedAt?: Date; settledMinutes?: number }
  | { kind: 'nappy'; at: Date; by: StaffId; state: 'wet' | 'soiled' | 'dry' }
  | { kind: 'activity'; at: Date; by: StaffId; title: string; detail?: string }
  | { kind: 'medicine'; at: Date; by: StaffId; name: string; dose: string; consentSigned: boolean }
  | { kind: 'note'; at: Date; by: StaffId; text: string }
  | { kind: 'departure'; at: Date; by: StaffId; collectedBy: string }

export type DailySheet = Readonly<{
  childId: ChildId
  date: Date
  entries: ReadonlyArray<SheetEntry>
  updatedAt: Date
}>

// Domain queries: these belong to the sheet, not to a screen.
export const currentNap = (sheet: DailySheet): Extract<SheetEntry, { kind: 'nap' }> | null => {
  const naps = sheet.entries.filter((e): e is Extract<SheetEntry, { kind: 'nap' }> => e.kind === 'nap')
  const open = naps.find((n) => !n.endedAt)
  return open ?? null
}

export const napMinutes = (nap: Extract<SheetEntry, { kind: 'nap' }>, now: Date) =>
  Math.max(0, Math.round(((nap.endedAt ?? now).getTime() - nap.at.getTime()) / 60000))

export const latestMood = (sheet: DailySheet): Mood | null => {
  for (let i = sheet.entries.length - 1; i >= 0; i -= 1) {
    const e = sheet.entries[i]
    if (e.kind === 'arrival' && e.mood) return e.mood
  }
  return null
}

export const hasArrived = (sheet: DailySheet) => sheet.entries.some((e) => e.kind === 'arrival')
export const hasLeft = (sheet: DailySheet) => sheet.entries.some((e) => e.kind === 'departure')
