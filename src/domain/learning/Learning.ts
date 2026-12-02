import type { DevelopmentArea } from '../development/Development'
import type { RoomStage } from '../child/Child'

import { pick, pickWeighted, sample, shuffle, type Rng } from './Random'
import { categories, wordById, words, wordsIn, type Word, type WordCategory } from './Words'
import { KNOWN_BOX, stateOf, updateMastery, weightFor, type MasteryMap } from './Mastery'
import { numberInWords } from '../billing/Words'
import { capitalise } from './Speech'

export { seeded, shuffle } from './Random'
export type { Rng } from './Random'

export type GameId = 'counting' | 'colours' | 'shapes' | 'letters' | 'listen' | 'memory'
export type Level = 1 | 2 | 3
export const gameIds: ReadonlyArray<GameId> = ['listen', 'counting', 'colours', 'shapes', 'letters', 'memory']

export type GameInfo = Readonly<{ id: GameId; title: string; tagline: string; area: DevelopmentArea }>
export const games: Readonly<Record<GameId, GameInfo>> = {
  listen: { id: 'listen', title: 'Listen and tap', tagline: 'Hear a word, find the picture', area: 'language' },
  counting: { id: 'counting', title: 'Count with me', tagline: 'Count the mangoes, hens and goats', area: 'thinking' },
  colours: { id: 'colours', title: 'Colour match', tagline: 'Find the same colour', area: 'creative' },
  shapes: { id: 'shapes', title: 'Shape hunt', tagline: 'Circles, squares, stars and more', area: 'thinking' },
  letters: { id: 'letters', title: 'First sounds', tagline: 'What starts with M?', area: 'language' },
  memory: { id: 'memory', title: 'Memory pairs', tagline: 'Flip cards and find the twins', area: 'thinking' },
}

export type Shape = 'circle' | 'square' | 'triangle' | 'star' | 'heart'

export type Visual =
  | { kind: 'items'; glyph: string; count: number }
  | { kind: 'colour'; hex: string }
  | { kind: 'shape'; shape: Shape; hex: string }
  | { kind: 'letter'; letter: string }
  | { kind: 'listen' }
  | { kind: 'none' }

// `say` is what the voice reads when a choice is touched; `label` is what is shown.
export type Option = Readonly<{ label: string; say?: string; glyph?: string; hex?: string; shape?: Shape }>

// `say` is read aloud when the question appears, `reveal` after a right answer. `wordId` links a question to the word bank for spaced practice.
export type Question = Readonly<{ id: string; prompt: string; say: string; reveal: string; hint: string; visual: Visual; options: ReadonlyArray<Option>; answer: number; wordId?: string }>

export const QUESTIONS_PER_ROUND = 5

const COLOURS = [
  { name: 'red', hex: '#E5484D' }, { name: 'yellow', hex: '#F5C518' }, { name: 'blue', hex: '#3B82F6' }, { name: 'green', hex: '#2F9E5B' },
  { name: 'orange', hex: '#F97316' }, { name: 'purple', hex: '#8B5CF6' }, { name: 'pink', hex: '#EC4899' }, { name: 'brown', hex: '#92400E' },
] as const
const THINGS = [
  { glyph: '🥭', one: 'mango', plural: 'mangoes' }, { glyph: '🍌', one: 'banana', plural: 'bananas' }, { glyph: '🍍', one: 'pineapple', plural: 'pineapples' }, { glyph: '🐓', one: 'hen', plural: 'hens' },
  { glyph: '🐐', one: 'goat', plural: 'goats' }, { glyph: '🐒', one: 'monkey', plural: 'monkeys' }, { glyph: '🐟', one: 'fish', plural: 'fish' }, { glyph: '🌴', one: 'palm tree', plural: 'palm trees' },
] as const
const SOUNDS = ['A', 'B', 'C', 'D', 'F', 'G', 'H', 'M', 'O', 'P', 'S', 'T']
const SHAPES: ReadonlyArray<Shape> = ['circle', 'square', 'triangle', 'star', 'heart']

// The correct answer is placed at a random position among distractors.
function withAnswer(correct: Option, distractors: ReadonlyArray<Option>, rng: Rng): { options: Option[]; answer: number } {
  const options = shuffle([correct, ...distractors], rng)
  return { options, answer: options.findIndex((o) => o === correct) }
}

function counting(level: Level, i: number, rng: Rng): Question {
  const max = level === 1 ? 3 : level === 2 ? 6 : 10
  const n = 1 + Math.floor(rng() * max)
  const thing = pick(THINGS, rng)
  const wrong = sample([...Array(max).keys()].map((x) => x + 1).filter((x) => x !== n), 2, rng)
  const prompt = `How many ${thing.plural}?`
  const { options, answer } = withAnswer({ label: String(n), say: numberInWords(n) }, wrong.map((x) => ({ label: String(x), say: numberInWords(x) })), rng)
  return {
    id: `c${i}`, prompt, say: prompt, reveal: n === 1 ? `One ${thing.one}!` : `${capitalise(numberInWords(n))} ${thing.plural}!`,
    hint: 'Touch each one and count together.', visual: { kind: 'items', glyph: thing.glyph, count: n }, options, answer,
  }
}

function colours(level: Level, i: number, rng: Rng): Question {
  const pool = level === 1 ? COLOURS.slice(0, 3) : level === 2 ? COLOURS.slice(0, 5) : COLOURS
  const target = pick(pool, rng)
  const others = sample(pool.filter((c) => c.name !== target.name), level === 1 ? 2 : 3, rng)
  const { options, answer } = withAnswer({ label: target.name, say: target.name, hex: target.hex }, others.map((c) => ({ label: c.name, say: c.name, hex: c.hex })), rng)
  const reveal = `${capitalise(target.name)}!`
  // At level 3 the colour is named, so a child who knows the word can use it; below that it is pure matching.
  return level === 3
    ? { id: `k${i}`, prompt: `Find ${target.name}`, say: `Find ${target.name}`, reveal, hint: `Say it together: ${target.name}.`, visual: { kind: 'none' }, options, answer }
    : { id: `k${i}`, prompt: 'Find the same colour', say: 'Find the same colour', reveal, hint: `This one is ${target.name}.`, visual: { kind: 'colour', hex: target.hex }, options, answer }
}

function shapes(level: Level, i: number, rng: Rng): Question {
  const pool = level === 1 ? SHAPES.slice(0, 3) : SHAPES
  const target = pick(pool, rng)
  const hex = pick(COLOURS, rng).hex
  const others = sample(pool.filter((s) => s !== target), level === 1 ? 2 : 3, rng)
  const { options, answer } = withAnswer({ label: target, say: target, shape: target, hex }, others.map((s) => ({ label: s, say: s, shape: s, hex })), rng)
  return { id: `s${i}`, prompt: 'Which shape is the same?', say: 'Which shape is the same?', reveal: `A ${target}!`, hint: `It is a ${target}.`, visual: { kind: 'shape', shape: target, hex: level === 3 ? '#64748B' : hex }, options, answer }
}

function letters(level: Level, i: number, rng: Rng): Question {
  const pool = words.filter((x) => SOUNDS.includes(x.text[0] as string))
  const allowed = level === 1 ? 'MBG' : level === 2 ? 'MBGHFPS' : SOUNDS.join('')
  const usable = pool.filter((x) => allowed.includes(x.text[0] as string))
  const target = pick(usable, rng)
  const letter = target.text[0] as string
  const others = sample(usable.filter((x) => x.text[0] !== letter), level === 1 ? 1 : 2, rng)
  const { options, answer } = withAnswer({ label: target.text, say: target.text, glyph: target.glyph }, others.map((x) => ({ label: x.text, say: x.text, glyph: x.glyph })), rng)
  const prompt = `What starts with ${letter}?`
  return { id: `l${i}`, prompt, say: prompt, reveal: `${letter} for ${target.text}!`, hint: `${letter} for ${target.text}. Say the sound together.`, visual: { kind: 'letter', letter }, options, answer, wordId: target.id }
}

// "Listen and tap": the voice says a word and the child finds the picture. No reading at all.
// Words the child finds hard come round more often; level decides how alike the choices are.
function listen(level: Level, i: number, rng: Rng, mastery: MasteryMap): Question {
  const target = pickWeighted(words, (x) => weightFor(mastery[x.id]), 1, rng)[0] as Word
  const count = level === 1 ? 2 : level === 2 ? 3 : 4
  const same = wordsIn(target.category).filter((x) => x.id !== target.id)
  const other = words.filter((x) => x.category !== target.category)
  // Level 1 mixes categories so the choices look very different; higher levels use look-alike choices from the same group.
  const distractors = level === 1 ? sample(other, count - 1, rng) : sample(same, count - 1, rng)
  const { options, answer } = withAnswer({ label: target.text, say: target.text, glyph: target.glyph }, distractors.map((x) => ({ label: x.text, say: x.text, glyph: x.glyph })), rng)
  const say = `Where is the ${target.text.toLowerCase()}?`
  return { id: `w${i}`, prompt: 'Listen, then tap', say, reveal: `${target.text}!`, hint: `Listen for the word: ${target.text}.`, visual: { kind: 'listen' }, options, answer, wordId: target.id }
}

export function generateRound(game: Exclude<GameId, 'memory'>, level: Level, rng: Rng, mastery: MasteryMap = {}): ReadonlyArray<Question> {
  const make = (lv: Level, i: number): Question => (game === 'listen' ? listen(lv, i, rng, mastery) : { counting, colours, shapes, letters }[game](lv, i, rng))
  const out: Question[] = []
  for (let i = 0; i < QUESTIONS_PER_ROUND; i += 1) {
    const same = (q: Question) => out.some((o) => o.prompt === q.prompt && o.say === q.say && JSON.stringify(o.options[o.answer]) === JSON.stringify(q.options[q.answer]))
    let q = make(level, i)
    // Never ask the same thing twice in one round.
    for (let tries = 0; tries < 12 && same(q); tries += 1) q = make(level, i)
    out.push(q)
  }
  return out
}

// ---- Memory pairs ----------------------------------------------------------------------------------------------------

export type Card = Readonly<{ id: string; pairId: string; glyph: string }>
export type MemoryState = Readonly<{ cards: ReadonlyArray<Card>; faceUp: ReadonlyArray<string>; matched: ReadonlyArray<string>; moves: number }>

const FACES = ['🐓', '🐐', '🐄', '🐒', '🐟', '🥭', '🍌', '🍍', '🍊', '🌴', '☀️', '🍎']
export const pairsFor = (level: Level) => (level === 1 ? 2 : level === 2 ? 3 : 6)

export function newMemory(level: Level, rng: Rng): MemoryState {
  const faces = sample(FACES, pairsFor(level), rng)
  const cards = shuffle(faces.flatMap((glyph, i) => [{ id: `${i}a`, pairId: `p${i}`, glyph }, { id: `${i}b`, pairId: `p${i}`, glyph }]), rng)
  return { cards, faceUp: [], matched: [], moves: 0 }
}

export const isFaceUp = (s: MemoryState, id: string) => s.faceUp.includes(id) || s.matched.includes(s.cards.find((c) => c.id === id)?.pairId ?? '')
export const needsSettle = (s: MemoryState) => s.faceUp.length === 2
export const memoryDone = (s: MemoryState) => s.matched.length * 2 === s.cards.length

export function flipCard(s: MemoryState, id: string): MemoryState {
  const card = s.cards.find((c) => c.id === id)
  if (!card || isFaceUp(s, id) || s.faceUp.length >= 2) return s
  const up = [...s.faceUp, id]
  if (up.length < 2) return { ...s, faceUp: up }
  const first = s.cards.find((c) => c.id === up[0])
  return first?.pairId === card.pairId
    ? { ...s, faceUp: [], matched: [...s.matched, card.pairId], moves: s.moves + 1 }
    : { ...s, faceUp: up, moves: s.moves + 1 }
}

// Called after a short pause so the child can see both cards before a wrong pair turns back over.
export const settle = (s: MemoryState): MemoryState => (needsSettle(s) ? { ...s, faceUp: [] } : s)

// ---- Stars and levels ------------------------------------------------------------------------------------------------

export type Stars = 1 | 2 | 3
export const starsForMistakes = (mistakes: number): Stars => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1)
export const starsForMemory = (pairs: number, moves: number): Stars => (moves <= pairs + 1 ? 3 : moves <= pairs * 2 ? 2 : 1)

export const ageLevel = (ageMonths: number): Level => (ageMonths < 30 ? 1 : ageMonths < 42 ? 2 : 3)

export type GameProgress = Readonly<{ plays: number; best: number; unlocked: Level; lastAt?: number }>
export type DayStats = Readonly<{ stars: number; rounds: number }>
export type LearningProgress = Readonly<{
  stars: number
  games: Readonly<Record<GameId, GameProgress>>
  homeDone: ReadonlyArray<string>
  words: MasteryMap
  // Keyed by local calendar day, "2026-10-29".
  days: Readonly<Record<string, DayStats>>
}>

export const emptyProgress = (): LearningProgress => ({
  stars: 0, homeDone: [], words: {}, days: {},
  games: Object.fromEntries(gameIds.map((g) => [g, { plays: 0, best: 0, unlocked: 1 as Level }])) as Record<GameId, GameProgress>,
})

// A child plays at their age level, or higher once they have earned 3 stars at the level below.
export const levelToPlay = (ageMonths: number, p: GameProgress): Level => Math.min(3, Math.max(ageLevel(ageMonths), p.unlocked)) as Level

export const dayKey = (ts: number | Date): string => {
  const d = typeof ts === 'number' ? new Date(ts) : ts
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const KEEP_DAYS = 60

export type WordOutcome = Readonly<{ wordId: string; firstTry: boolean }>

export function recordRound(p: LearningProgress, game: GameId, level: Level, stars: Stars, at: number, outcomes: ReadonlyArray<WordOutcome> = []): { progress: LearningProgress; unlockedNext: boolean } {
  const g = p.games[game]
  const unlockedNext = stars === 3 && level === g.unlocked && level < 3
  const next: GameProgress = { plays: g.plays + 1, best: Math.max(g.best, stars), unlocked: unlockedNext ? ((level + 1) as Level) : g.unlocked, lastAt: at }
  const key = dayKey(at)
  const today = p.days[key] ?? { stars: 0, rounds: 0 }
  const days = Object.fromEntries(Object.entries({ ...p.days, [key]: { stars: today.stars + stars, rounds: today.rounds + 1 } }).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-KEEP_DAYS))
  const wordsNow = outcomes.reduce((m, o) => updateMastery(m, o.wordId, o.firstTry, at), p.words)
  return { progress: { ...p, stars: p.stars + stars, games: { ...p.games, [game]: next }, words: wordsNow, days }, unlockedNext }
}

// ---- Daily goal, streak and the parent's weekly report ---------------------------------------------------------------

const DAY_MS = 86_400_000
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

// Days in a row with at least one round. Today not being played yet does not break a streak that is still alive from yesterday.
export function streak(days: LearningProgress['days'], now: Date): number {
  let cursor = days[dayKey(now)] ? now : addDays(now, -1)
  let n = 0
  while (days[dayKey(cursor)]) { n += 1; cursor = addDays(cursor, -1) }
  return n
}

export const GOAL_CHOICES = [3, 5, 10] as const
export type DailyGoal = (typeof GOAL_CHOICES)[number]

export type WeeklyReport = Readonly<{
  activeDays: number
  rounds: number
  stars: number
  streak: number
  todayStars: number
  goal: number
  goalMet: boolean
  known: ReadonlyArray<Word>
  learning: ReadonlyArray<Word>
  tricky: ReadonlyArray<Word>
  bestSkill: GameId | null
  tip: string | null
}>

export function weeklyReport(p: LearningProgress, now: Date, goal: number): WeeklyReport {
  let activeDays = 0, rounds = 0, stars = 0
  for (let i = 0; i < 7; i += 1) { const d = p.days[dayKey(addDays(now, -i))]; if (d) { activeDays += 1; rounds += d.rounds; stars += d.stars } }
  const todayStars = p.days[dayKey(now)]?.stars ?? 0
  const seen = words.filter((x) => p.words[x.id])
  const known = seen.filter((x) => stateOf(p.words[x.id]) === 'known')
  const learning = seen.filter((x) => stateOf(p.words[x.id]) === 'learning')
  const tricky = seen.filter((x) => { const m = p.words[x.id]!; return m.missed >= 2 && m.box < KNOWN_BOX }).sort((a, b) => (p.words[b.id]!.missed - p.words[a.id]!.missed)).slice(0, 4)
  const played = gameIds.filter((g) => p.games[g].plays > 0)
  const bestSkill = played.length ? played.slice().sort((a, b) => p.games[b].best - p.games[a].best || p.games[b].plays - p.games[a].plays)[0] ?? null : null
  const t = tricky[0]
  return {
    activeDays, rounds, stars, streak: streak(p.days, now), todayStars, goal, goalMet: todayStars >= goal, known, learning, tricky, bestSkill,
    tip: t ? `Try the word "${t.text.toLowerCase()}" at home this week. Point to it, say it together, and let them say it back.` : null,
  }
}

export { DAY_MS, categories, wordById, words, wordsIn }
export type { Word, WordCategory }

// ---- Grown-up gate and screen time -----------------------------------------------------------------------------------

export type Gate = Readonly<{ question: string; options: ReadonlyArray<number>; answer: number }>
// A sum a child who is still learning to count cannot do, but any adult can.
export function makeGate(rng: Rng): Gate {
  const a = 6 + Math.floor(rng() * 4), b = 5 + Math.floor(rng() * 5)
  const answer = a + b
  return { question: `${a} + ${b}`, options: shuffle([answer, answer + 1, answer - 2], rng), answer }
}

export const SESSION_CHOICES = [5, 10, 15, 20] as const
export type SessionMinutes = (typeof SESSION_CHOICES)[number]
export const breakDue = (startedAt: number, now: number, minutes: number) => now - startedAt >= minutes * 60_000

// ---- Weekly theme and home activities --------------------------------------------------------------------------------

export type HomeActivity = Readonly<{ id: string; title: string; minutes: number; materials: string; how: string; area: DevelopmentArea }>
export type WeeklyTheme = Readonly<{ id: string; title: string; blurb: string; glyph: string; words: ReadonlyArray<string>; activities: ReadonlyArray<HomeActivity> }>

export interface LearningRepository {
  theme(stage: RoomStage, now: Date): Promise<WeeklyTheme>
}

export type KidsSettings = Readonly<{ sessionMinutes: SessionMinutes; sound: boolean; dailyGoal: DailyGoal }>
export const defaultKidsSettings: KidsSettings = { sessionMinutes: 10, sound: true, dailyGoal: 5 }

export interface LearningStore {
  progress(childId: string): Promise<LearningProgress>
  saveProgress(childId: string, p: LearningProgress): Promise<void>
  settings(): Promise<KidsSettings>
  saveSettings(s: KidsSettings): Promise<void>
}
