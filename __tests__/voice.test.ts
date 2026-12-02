import { GOAL_CHOICES, dayKey, emptyProgress, gameIds, generateRound, recordRound, seeded, streak, weeklyReport, words, wordsIn, categories, type Level, type LearningProgress, type LearningStore, type KidsSettings, defaultKidsSettings } from '../src/domain/learning/Learning'
import { KNOWN_BOX, stateOf, updateMastery, weightFor, type MasteryMap } from '../src/domain/learning/Mastery'
import { countAloud, praise, tryAgain, type Speaker } from '../src/domain/learning/Speech'
import { pickWeighted } from '../src/domain/learning/Random'
import { ChangeKidsSettings, FinishRound, GetLearningHome, GetWordLibrary, Narrator, StartRound } from '../src/application/learningUseCases'
import { InMemoryLearningRepository } from '../src/infrastructure/inMemory/learningRepository'
import { aminataId, children } from '../src/infrastructure/inMemory/seed'

const levels: Level[] = [1, 2, 3]
const aminata = children.find((c) => c.id === aminataId)!
const clock = { now: () => new Date() }

describe('word bank', () => {
  it('has unique ids and a picture and a name for every word', () => {
    expect(new Set(words.map((w) => w.id)).size).toBe(words.length)
    for (const w of words) { expect(w.glyph.length).toBeGreaterThan(0); expect(w.text.length).toBeGreaterThan(1) }
  })
  it('has enough words in every category to build look-alike choices', () => { for (const c of categories) expect(wordsIn(c.id).length).toBeGreaterThanOrEqual(7) })
})

describe('listen and tap', () => {
  it('always has one right answer among distinct words, at every level', () => {
    for (const level of levels) for (let seed = 1; seed <= 60; seed += 1) for (const q of generateRound('listen', level, seeded(seed))) {
      expect(q.options[q.answer]?.say).toBe(words.find((w) => w.id === q.wordId)?.text)
      const names = q.options.map((o) => o.label); expect(new Set(names).size).toBe(names.length)
      expect(q.options.length).toBe(level === 1 ? 2 : level === 2 ? 3 : 4)
      expect(q.say.toLowerCase()).toContain(q.options[q.answer]!.label.toLowerCase())
    }
  })
  it('uses choices from a different group at level 1 and from the same group above it', () => {
    const cat = (label: string) => words.find((w) => w.text === label)!.category
    for (let seed = 1; seed <= 40; seed += 1) {
      for (const q of generateRound('listen', 1, seeded(seed))) expect(new Set(q.options.map((o) => cat(o.label))).size).toBe(2)
      for (const q of generateRound('listen', 3, seeded(seed))) expect(new Set(q.options.map((o) => cat(o.label))).size).toBe(1)
    }
  })
  it('never asks the same thing twice in one round', () => {
    for (let seed = 1; seed <= 80; seed += 1) { const ids = generateRound('listen', 2, seeded(seed)).map((q) => q.wordId); expect(new Set(ids).size).toBe(ids.length) }
  })
  it('asks about hard words far more often than known ones', () => {
    let m: MasteryMap = {}
    for (const w of words) for (let i = 0; i < KNOWN_BOX; i += 1) m = updateMastery(m, w.id, true, 1)
    m = updateMastery(updateMastery(m, 'goat', false, 2), 'goat', false, 3)
    const rng = seeded(5); let goat = 0, hen = 0
    for (let i = 0; i < 400; i += 1) { const ids = generateRound('listen', 1, rng, m).map((q) => q.wordId); if (ids.includes('goat')) goat += 1; if (ids.includes('hen')) hen += 1 }
    expect(goat).toBeGreaterThan(110) // a word the child keeps missing is in roughly two rounds in five
    expect(goat).toBeGreaterThan(hen * 3) // and far more often than one they know
  })
})

describe('spoken text', () => {
  it('counting says numbers as words and reveals the right plural', () => {
    for (let seed = 1; seed <= 40; seed += 1) for (const q of generateRound('counting', 3, seeded(seed))) {
      expect(q.options.every((o) => /^[a-z-]+$/.test(o.say ?? ''))).toBe(true)
      if (q.visual.kind === 'items' && q.visual.count === 1) expect(q.reveal).toMatch(/^One [a-z ]+!$/)
    }
  })
  it('every question has something to say, and every option can be named', () => {
    for (const g of gameIds.filter((x) => x !== 'memory')) for (const level of levels) for (const q of generateRound(g as 'counting', level, seeded(3))) {
      expect(q.say.length).toBeGreaterThan(3); expect(q.reveal.length).toBeGreaterThan(2); for (const o of q.options) expect((o.say ?? o.label).length).toBeGreaterThan(0)
    }
  })
  it('counts aloud with pauses, and praises by name', () => {
    expect(countAloud(3)).toBe('one, two, three')
    expect(praise('Aminata', seeded(1))).toMatch(/, Aminata!$/)
    expect(tryAgain(seeded(1)).length).toBeGreaterThan(3)
  })
})

describe('spaced practice', () => {
  it('moves up on a right first try, falls two boxes on a miss, and never below zero', () => {
    let m: MasteryMap = {}
    m = updateMastery(m, 'hen', true, 1); m = updateMastery(m, 'hen', true, 2); m = updateMastery(m, 'hen', true, 3)
    expect(stateOf(m.hen)).toBe('known')
    m = updateMastery(m, 'hen', false, 4)
    expect(m.hen).toMatchObject({ box: 1, missed: 1, seen: 4 }); expect(stateOf(m.hen)).toBe('learning')
    expect(updateMastery(updateMastery({}, 'dog', false, 1), 'dog', false, 2).dog?.box).toBe(0)
  })
  it('weights new and struggling words above mastered ones', () => {
    expect(weightFor(undefined)).toBeGreaterThan(weightFor({ box: 4, seen: 5, missed: 0, lastAt: 1 }))
    expect(weightFor({ box: 0, seen: 3, missed: 2, lastAt: 1 })).toBeGreaterThan(weightFor({ box: 2, seen: 3, missed: 1, lastAt: 1 }))
  })
  it('weighted draw never repeats an item and handles asking for more than exist', () => {
    const out = pickWeighted([1, 2, 3], () => 1, 10, seeded(1)); expect([...out].sort()).toEqual([1, 2, 3])
  })
})

describe('streak, goal and weekly report', () => {
  const at = (daysBack: number) => { const d = new Date(2026, 9, 29, 15); d.setDate(d.getDate() - daysBack); return d }
  const play = (p: LearningProgress, daysBack: number, stars: 1 | 2 | 3 = 3, outcomes: Array<{ wordId: string; firstTry: boolean }> = []) => recordRound(p, 'listen', 1, stars, at(daysBack).getTime(), outcomes).progress
  it('counts consecutive days, and keeps a streak alive when today has not been played yet', () => {
    let p = emptyProgress()
    for (const d of [1, 2, 3]) p = play(p, d)
    expect(streak(p.days, at(0))).toBe(3)
    p = play(p, 0); expect(streak(p.days, at(0))).toBe(4)
    p = play(emptyProgress(), 3); expect(streak(p.days, at(0))).toBe(0)
  })
  it('totals the last seven days and tracks the daily goal', () => {
    let p = emptyProgress()
    p = play(p, 0, 3); p = play(p, 0, 2); p = play(p, 2, 3); p = play(p, 10, 3)
    const r = weeklyReport(p, at(0), 5)
    expect(r).toMatchObject({ activeDays: 2, rounds: 3, stars: 8, todayStars: 5, goalMet: true })
    expect(weeklyReport(p, at(0), 10).goalMet).toBe(false)
    expect(GOAL_CHOICES).toEqual([3, 5, 10])
  })
  it('lists known, learning and tricky words, with a tip for the trickiest', () => {
    let p = emptyProgress()
    for (let i = 0; i < 3; i += 1) p = play(p, 0, 3, [{ wordId: 'mango', firstTry: true }])
    p = play(p, 0, 1, [{ wordId: 'goat', firstTry: false }, { wordId: 'goat', firstTry: false }, { wordId: 'hen', firstTry: true }])
    const r = weeklyReport(p, at(0), 5)
    expect(r.known.map((w) => w.text)).toEqual(['Mango'])
    expect(r.learning.map((w) => w.text).sort()).toEqual(['Goat', 'Hen'])
    expect(r.tricky.map((w) => w.text)).toEqual(['Goat']); expect(r.tip).toContain('goat')
  })
  it('prunes very old days and uses local calendar days', () => {
    let p = emptyProgress()
    for (let d = 0; d < 80; d += 1) p = play(p, d)
    expect(Object.keys(p.days).length).toBeLessThanOrEqual(60)
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

class FakeSpeaker implements Speaker { log: string[] = []; speak(t: string, o?: { slow?: boolean }) { this.log.push(`${o?.slow ? 'slow:' : ''}${t}`) } stop() { this.log.push('<stop>') } }
class MemStore implements LearningStore {
  p = new Map<string, LearningProgress>(); s: KidsSettings = defaultKidsSettings
  async progress(id: string) { return this.p.get(id) ?? emptyProgress() }
  async saveProgress(id: string, v: LearningProgress) { this.p.set(id, v) }
  async settings() { return this.s }
  async saveSettings(s: KidsSettings) { this.s = s }
}

describe('narrator', () => {
  it('interrupts what is being said, queues a follow-up, and is silent when switched off', () => {
    const sp = new FakeSpeaker(); const n = new Narrator(sp)
    n.say('Blue'); n.sayNext('Try again'); n.say('Mango', { slow: true })
    expect(sp.log).toEqual(['<stop>', 'Blue', 'Try again', '<stop>', 'slow:Mango'])
    n.setEnabled(false); sp.log.length = 0; n.say('Hello'); n.sayNext('Hello')
    expect(sp.log).toEqual([])
  })
  it('survives a speaker that throws', () => {
    const bad: Speaker = { speak() { throw new Error('no voice') }, stop() { throw new Error('no voice') } }
    const n = new Narrator(bad); expect(() => { n.say('Hi'); n.sayNext('Hi'); n.stop() }).not.toThrow()
  })
})

describe('learning flow with words', () => {
  it('records word outcomes from a round and shows them in the home and the library', async () => {
    const store = new MemStore()
    const plan = await new StartRound(store, clock, seeded(4)).execute(aminata, 'listen')
    if (plan.game === 'memory') throw new Error('expected questions')
    const outcomes = plan.questions.map((q, i) => ({ wordId: q.wordId as string, firstTry: i !== 0 }))
    const res = await new FinishRound(store, clock).execute(aminata, plan, 1, outcomes)
    expect(res.stars).toBe(2)
    const home = await new GetLearningHome(new InMemoryLearningRepository(), store, clock).execute(aminata)
    expect(home.report.rounds).toBe(1); expect(home.report.todayStars).toBe(2); expect(home.report.streak).toBe(1)
    const lib = await new GetWordLibrary(store).execute(aminata)
    expect(lib.flatMap((g) => g.words).filter((w) => w.state !== 'new').length).toBe(5)
    expect(lib.reduce((t, g) => t + g.words.length, 0)).toBe(words.length)
  })
  it('changes sound, goal and screen time without losing the other settings, and rejects odd values', async () => {
    const store = new MemStore(); const change = new ChangeKidsSettings(store)
    await change.execute({ sound: false }); await change.execute({ dailyGoal: 10 })
    expect(store.s).toEqual({ sessionMinutes: 10, sound: false, dailyGoal: 10 })
    expect((await change.execute({ dailyGoal: 7 as never })).ok).toBe(false)
    expect((await change.execute({ sessionMinutes: 3 as never })).ok).toBe(false)
  })
})
