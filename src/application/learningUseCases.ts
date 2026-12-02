import type { Child } from '../domain/child/Child'
import type { Clock } from '../domain/shared/Clock'
import { fail, ok, domainError, type Result } from '../domain/shared/Result'
import {
  categories, defaultKidsSettings, emptyProgress, gameIds, games, GOAL_CHOICES, generateRound, levelToPlay, makeGate, newMemory, pairsFor, recordRound, SESSION_CHOICES,
  starsForMemory, starsForMistakes, weeklyReport, words, wordsIn,
  type Gate, type GameId, type GameInfo, type KidsSettings, type LearningProgress, type LearningRepository, type LearningStore,
  type Level, type MemoryState, type Question, type Rng, type SessionMinutes, type Stars, type WeeklyTheme, type HomeActivity, type WeeklyReport, type Word, type WordCategory, type WordOutcome,
} from '../domain/learning/Learning'
import { stateOf, type WordState } from '../domain/learning/Mastery'
import type { SpeakOptions, Speaker } from '../domain/learning/Speech'

const ageMonths = (c: Child, now: Date) => (now.getFullYear() - c.dateOfBirth.getFullYear()) * 12 + (now.getMonth() - c.dateOfBirth.getMonth())

export type GameCard = GameInfo & { level: Level; best: number; plays: number }
export type ActivityView = HomeActivity & { done: boolean }

export type LearningHome = Readonly<{
  theme: WeeklyTheme
  games: ReadonlyArray<GameCard>
  stars: number
  rounds: number
  activities: ReadonlyArray<ActivityView>
  settings: KidsSettings
  report: WeeklyReport
  wordsKnown: number
  wordsTotal: number
}>

export class GetLearningHome {
  constructor(private repo: LearningRepository, private store: LearningStore, private clock: Clock) {}
  async execute(child: Child): Promise<LearningHome> {
    const now = this.clock.now()
    const [theme, progress, settings] = await Promise.all([this.repo.theme(child.room.stage, now), this.store.progress(child.id), this.store.settings().catch(() => defaultKidsSettings)])
    const months = ageMonths(child, now)
    return {
      theme, settings, stars: progress.stars, rounds: gameIds.reduce((t, g) => t + progress.games[g].plays, 0),
      report: weeklyReport(progress, now, settings.dailyGoal),
      wordsKnown: words.filter((w) => stateOf(progress.words[w.id]) === 'known').length, wordsTotal: words.length,
      games: gameIds.map((id) => ({ ...games[id], level: levelToPlay(months, progress.games[id]), best: progress.games[id].best, plays: progress.games[id].plays })),
      activities: theme.activities.map((a) => ({ ...a, done: progress.homeDone.includes(a.id) })),
    }
  }
}

export type RoundPlan =
  | { game: 'memory'; level: Level; pairs: number; state: MemoryState }
  | { game: Exclude<GameId, 'memory'>; level: Level; questions: ReadonlyArray<Question> }

export class StartRound {
  constructor(private store: LearningStore, private clock: Clock, private rng: Rng) {}
  async execute(child: Child, game: GameId): Promise<RoundPlan> {
    const progress = await this.store.progress(child.id)
    const level = levelToPlay(ageMonths(child, this.clock.now()), progress.games[game])
    return game === 'memory' ? { game, level, pairs: pairsFor(level), state: newMemory(level, this.rng) } : { game, level, questions: generateRound(game, level, this.rng, progress.words) }
  }
}

export type RoundResult = Readonly<{ stars: Stars; totalStars: number; unlockedNext: boolean; goalReached: boolean; streak: number; todayStars: number; goal: number }>

export class FinishRound {
  constructor(private store: LearningStore, private clock: Clock) {}
  // For memory, "effort" is the number of moves; for the other games it is the number of wrong taps.
  async execute(child: Child, plan: RoundPlan, effort: number, outcomes: ReadonlyArray<WordOutcome> = []): Promise<RoundResult> {
    const stars = plan.game === 'memory' ? starsForMemory(plan.pairs, effort) : starsForMistakes(effort)
    const [before, settings] = await Promise.all([this.store.progress(child.id), this.store.settings().catch(() => defaultKidsSettings)])
    const now = this.clock.now()
    const { progress, unlockedNext } = recordRound(before, plan.game, plan.level, stars, now.getTime(), outcomes)
    await this.store.saveProgress(child.id, progress).catch(() => undefined)
    const was = weeklyReport(before, now, settings.dailyGoal), is = weeklyReport(progress, now, settings.dailyGoal)
    // "Reached" only on the round that crosses the line, so the cheer happens once a day.
    return { stars, totalStars: progress.stars, unlockedNext, goalReached: !was.goalMet && is.goalMet, streak: is.streak, todayStars: is.todayStars, goal: settings.dailyGoal }
  }
}

export class ToggleHomeActivity {
  constructor(private store: LearningStore) {}
  async execute(child: Child, activityId: string): Promise<LearningProgress> {
    const p = await this.store.progress(child.id)
    const next: LearningProgress = { ...p, homeDone: p.homeDone.includes(activityId) ? p.homeDone.filter((x) => x !== activityId) : [...p.homeDone, activityId] }
    await this.store.saveProgress(child.id, next).catch(() => undefined)
    return next
  }
}

export class SetSessionLength {
  constructor(private store: LearningStore) {}
  async execute(minutes: number): Promise<Result<KidsSettings>> {
    if (!(SESSION_CHOICES as ReadonlyArray<number>).includes(minutes)) return fail(domainError('invalid', 'Choose 5, 10, 15 or 20 minutes.'))
    const s: KidsSettings = { ...(await this.store.settings().catch(() => defaultKidsSettings)), sessionMinutes: minutes as SessionMinutes }
    await this.store.saveSettings(s).catch(() => undefined)
    return ok(s)
  }
}

export class NewGate {
  constructor(private rng: Rng) {}
  execute(): Gate { return makeGate(this.rng) }
}

export class ChangeKidsSettings {
  constructor(private store: LearningStore) {}
  async execute(patch: Partial<KidsSettings>): Promise<Result<KidsSettings>> {
    if (patch.sessionMinutes !== undefined && !(SESSION_CHOICES as ReadonlyArray<number>).includes(patch.sessionMinutes)) return fail(domainError('invalid', 'Choose 5, 10, 15 or 20 minutes.'))
    if (patch.dailyGoal !== undefined && !(GOAL_CHOICES as ReadonlyArray<number>).includes(patch.dailyGoal)) return fail(domainError('invalid', 'Choose a goal of 3, 5 or 10 stars.'))
    const s: KidsSettings = { ...(await this.store.settings().catch(() => defaultKidsSettings)), ...patch }
    await this.store.saveSettings(s).catch(() => undefined)
    return ok(s)
  }
}

// The voice. Switched off by the sound setting; a Speaker that fails simply stays silent.
export class Narrator {
  private on = true
  constructor(private speaker: Speaker) {}
  setEnabled(on: boolean) { this.on = on; if (!on) this.speaker.stop() }
  get enabled() { return this.on }
  say(text: string, options?: SpeakOptions) {
    if (!this.on || !text.trim()) return
    try { this.speaker.stop(); this.speaker.speak(text, options) } catch { /* silence is acceptable */ }
  }
  // Queue after what is already being said, for a verdict that follows a spoken name.
  sayNext(text: string, options?: SpeakOptions) {
    if (!this.on || !text.trim()) return
    try { this.speaker.speak(text, options) } catch { /* silence is acceptable */ }
  }
  stop() { try { this.speaker.stop() } catch { /* nothing to stop */ } }
}

export type WordCard = Word & { state: WordState }
export type WordGroup = Readonly<{ id: WordCategory; title: string; glyph: string; bg: string; ink: string; words: ReadonlyArray<WordCard>; known: number }>

// The word library for the "Name it" explorer, with how well this child knows each word.
export class GetWordLibrary {
  constructor(private store: LearningStore) {}
  async execute(child: Child): Promise<ReadonlyArray<WordGroup>> {
    const p = await this.store.progress(child.id)
    return categories.map((c) => {
      const list = wordsIn(c.id).map((w) => ({ ...w, state: stateOf(p.words[w.id]) }))
      return { ...c, words: list, known: list.filter((w) => w.state === 'known').length }
    })
  }
}

export { emptyProgress }
