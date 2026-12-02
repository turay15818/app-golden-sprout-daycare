// Spaced practice in five boxes. A word answered right moves up a box; a miss sends it back, so the words a child finds hard come round more often.
export type WordMastery = Readonly<{ box: number; seen: number; missed: number; lastAt: number }>
export type MasteryMap = Readonly<Record<string, WordMastery>>

export const MAX_BOX = 4
export const KNOWN_BOX = 3

export function updateMastery(m: MasteryMap, wordId: string, correctFirstTry: boolean, at: number): MasteryMap {
  const cur = m[wordId] ?? { box: 0, seen: 0, missed: 0, lastAt: 0 }
  const box = correctFirstTry ? Math.min(MAX_BOX, cur.box + 1) : Math.max(0, cur.box - 2)
  return { ...m, [wordId]: { box, seen: cur.seen + 1, missed: cur.missed + (correctFirstTry ? 0 : 1), lastAt: at } }
}

export type WordState = 'new' | 'learning' | 'known'
export const stateOf = (w: WordMastery | undefined): WordState => (!w || w.seen === 0 ? 'new' : w.box >= KNOWN_BOX ? 'known' : 'learning')

const BOX_WEIGHT = [8, 5, 3, 1.5, 1] as const

// Words just missed come round most; mastered ones rarely; a word never seen sits in between so new words keep arriving.
// A word missed before and still low gets an extra push.
export const weightFor = (w: WordMastery | undefined): number => (!w ? 4 : (BOX_WEIGHT[w.box] ?? 1) + (w.missed > 0 && w.box < 2 ? 4 : 0))
