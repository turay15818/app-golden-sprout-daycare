import { SESSION_CHOICES, ageLevel, breakDue, emptyProgress, flipCard, gameIds, generateRound, isFaceUp, levelToPlay, makeGate, memoryDone, newMemory, pairsFor, recordRound, seeded, settle, starsForMemory, starsForMistakes, type Level, type MemoryState } from '../src/domain/learning/Learning'
import { FinishRound, GetLearningHome, SetSessionLength, StartRound, ToggleHomeActivity } from '../src/application/learningUseCases'
import { InMemoryLearningRepository } from '../src/infrastructure/inMemory/learningRepository'
import { children, aminataId, ibrahimId } from '../src/infrastructure/inMemory/seed'
import { defaultKidsSettings, type KidsSettings, type LearningProgress, type LearningStore } from '../src/domain/learning/Learning'

const levels: Level[] = [1, 2, 3]

describe('question rounds', () => {
  it.each(['counting', 'colours', 'shapes', 'letters'] as const)('%s: five valid questions at every level', (game) => {
    for (const level of levels) for (let seed = 1; seed <= 40; seed += 1) {
      const qs = generateRound(game, level, seeded(seed))
      expect(qs).toHaveLength(5)
      for (const q of qs) {
        expect(q.options.length).toBeGreaterThanOrEqual(2)
        expect(q.options[q.answer]).toBeDefined()
        // The right answer must be unique, otherwise a child is told they are wrong for a correct tap.
        const keys = q.options.map((o) => `${o.label}|${o.hex ?? ''}|${o.shape ?? ''}`)
        expect(new Set(keys).size).toBe(keys.length)
      }
    }
  })
  it('counting shows exactly the number that is the answer, and stays inside the level range', () => {
    for (const level of levels) for (let seed = 1; seed <= 40; seed += 1) for (const q of generateRound('counting', level, seeded(seed))) {
      if (q.visual.kind !== 'items') throw new Error('expected items')
      expect(q.options[q.answer]?.label).toBe(String(q.visual.count))
      expect(q.visual.count).toBeLessThanOrEqual(level === 1 ? 3 : level === 2 ? 6 : 10)
    }
  })
  it('letters: the right option really starts with the letter asked for', () => {
    for (let seed = 1; seed <= 60; seed += 1) for (const q of generateRound('letters', 3, seeded(seed))) {
      if (q.visual.kind !== 'letter') throw new Error('expected letter')
      expect(q.options[q.answer]?.label[0]).toBe(q.visual.letter)
      q.options.forEach((o, i) => { if (i !== q.answer) expect(o.label[0]).not.toBe(q.visual.kind === 'letter' ? q.visual.letter : '') })
    }
  })
  it('colours: matching shows the same colour as the answer', () => {
    for (let seed = 1; seed <= 40; seed += 1) for (const q of generateRound('colours', 2, seeded(seed))) {
      if (q.visual.kind !== 'colour') throw new Error('expected colour')
      expect(q.options[q.answer]?.hex).toBe(q.visual.hex)
    }
  })
  it('is reproducible for the same seed', () => { expect(generateRound('shapes', 2, seeded(7))).toEqual(generateRound('shapes', 2, seeded(7))) })
})

describe('memory pairs', () => {
  const play = (s: MemoryState, a: string, b: string) => settle(flipCard(flipCard(s, a), b))
  it('deals pairs for every level', () => { for (const l of levels) { const s = newMemory(l, seeded(3)); expect(s.cards).toHaveLength(pairsFor(l) * 2) } })
  it('keeps a matching pair face up and counts one move', () => {
    const s = newMemory(1, seeded(5))
    const a = s.cards[0]!, b = s.cards.find((c) => c.pairId === a.pairId && c.id !== a.id)!
    const after = flipCard(flipCard(s, a.id), b.id)
    expect(after.matched).toEqual([a.pairId]); expect(after.moves).toBe(1); expect(isFaceUp(after, a.id)).toBe(true)
  })
  it('turns a wrong pair back over only after settle, and ignores a third tap meanwhile', () => {
    const s = newMemory(2, seeded(9))
    const a = s.cards[0]!, wrong = s.cards.find((c) => c.pairId !== a.pairId)!, third = s.cards.find((c) => c.id !== a.id && c.id !== wrong.id)!
    const two = flipCard(flipCard(s, a.id), wrong.id)
    expect(two.faceUp).toHaveLength(2)
    expect(flipCard(two, third.id)).toBe(two)
    expect(settle(two).faceUp).toHaveLength(0)
  })
  it('ignores flipping the same card twice, and finishes when everything is matched', () => {
    let s = newMemory(1, seeded(11))
    const a = s.cards[0]!
    expect(flipCard(flipCard(s, a.id), a.id).faceUp).toEqual([a.id])
    for (const pair of [...new Set(s.cards.map((c) => c.pairId))]) { const [x, y] = s.cards.filter((c) => c.pairId === pair); s = play(s, x!.id, y!.id) }
    expect(memoryDone(s)).toBe(true)
  })
  it('awards stars by efficiency', () => { expect([starsForMemory(3, 3), starsForMemory(3, 5), starsForMemory(3, 9)]).toEqual([3, 2, 1]) })
})

describe('stars, levels and progress', () => {
  it('maps mistakes to stars', () => { expect([0, 1, 2, 3, 5].map(starsForMistakes)).toEqual([3, 2, 2, 1, 1]) })
  it('starts toddlers gently and older children higher', () => { expect([20, 30, 41, 42, 60].map(ageLevel)).toEqual([1, 2, 2, 3, 3]) })
  it('unlocks the next level only after three stars at the current one', () => {
    let p = emptyProgress()
    let r = recordRound(p, 'counting', 1, 2, 1); p = r.progress
    expect(r.unlockedNext).toBe(false); expect(p.games.counting.unlocked).toBe(1)
    r = recordRound(p, 'counting', 1, 3, 2); p = r.progress
    expect(r.unlockedNext).toBe(true); expect(p.games.counting.unlocked).toBe(2); expect(p.stars).toBe(5)
    expect(levelToPlay(20, p.games.counting)).toBe(2)
    r = recordRound(p, 'counting', 1, 3, 3) // replaying an easier level never unlocks again
    expect(r.unlockedNext).toBe(false)
  })
  it('never goes above level 3', () => {
    const p = { ...emptyProgress(), games: { ...emptyProgress().games, memory: { plays: 9, best: 3, unlocked: 3 as Level } } }
    expect(recordRound(p, 'memory', 3, 3, 1).progress.games.memory.unlocked).toBe(3)
  })
})

describe('grown-up gate and screen time', () => {
  it('always has exactly one correct, distinct answer', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const g = makeGate(seeded(seed)); const [a, b] = g.question.split(' + ').map(Number)
      expect(g.options.filter((o) => o === (a as number) + (b as number))).toHaveLength(1)
      expect(g.answer).toBe((a as number) + (b as number)); expect(new Set(g.options).size).toBe(3)
    }
  })
  it('calls a break at the chosen minutes', () => { expect([breakDue(0, 9 * 60_000, 10), breakDue(0, 10 * 60_000, 10)]).toEqual([false, true]) })
})

class MemoryStore implements LearningStore {
  data = new Map<string, LearningProgress>(); s: KidsSettings = defaultKidsSettings
  async progress(id: string) { return this.data.get(id) ?? emptyProgress() }
  async saveProgress(id: string, p: LearningProgress) { this.data.set(id, p) }
  async settings() { return this.s }
  async saveSettings(s: KidsSettings) { this.s = s }
}
const clock = { now: () => new Date() }
const aminata = children.find((c) => c.id === aminataId)!
const ibrahim = children.find((c) => c.id === ibrahimId)!

describe('learning use cases', () => {
  it('builds the home with a theme, five games and three home activities', async () => {
    const home = await new GetLearningHome(new InMemoryLearningRepository(), new MemoryStore(), clock).execute(aminata)
    expect(home.games.map((g) => g.id)).toEqual(gameIds)
    expect(home.activities).toHaveLength(3); expect(home.theme.title.length).toBeGreaterThan(0)
    expect(home.games.every((g) => g.level >= 1 && g.level <= 3)).toBe(true)
  })
  it('plays, records stars per child, and keeps siblings separate', async () => {
    const store = new MemoryStore(); const rng = seeded(2)
    const start = new StartRound(store, clock, rng), finish = new FinishRound(store, clock)
    const plan = await start.execute(aminata, 'counting')
    const result = await finish.execute(aminata, plan, 0)
    expect(result.stars).toBe(3); expect(result.totalStars).toBe(3)
    expect((await store.progress(aminata.id)).games.counting.plays).toBe(1)
    expect((await store.progress(ibrahim.id)).stars).toBe(0)
    const memory = await start.execute(aminata, 'memory')
    expect(memory.game === 'memory' && memory.state.cards.length === memory.pairs * 2).toBe(true)
  })
  it('still finishes a round if saving fails', async () => {
    const store = new MemoryStore(); store.saveProgress = async () => { throw new Error('disk full') }
    const plan = await new StartRound(store, clock, seeded(1)).execute(aminata, 'colours')
    await expect(new FinishRound(store, clock).execute(aminata, plan, 1)).resolves.toMatchObject({ stars: 2 })
  })
  it('ticks home activities on and off', async () => {
    const store = new MemoryStore(); const toggle = new ToggleHomeActivity(store)
    expect((await toggle.execute(aminata, 'farm-hop')).homeDone).toEqual(['farm-hop'])
    expect((await toggle.execute(aminata, 'farm-hop')).homeDone).toEqual([])
  })
  it('only accepts the offered screen-time choices', async () => {
    const set = new SetSessionLength(new MemoryStore())
    expect((await set.execute(15)).ok).toBe(true); expect((await set.execute(47)).ok).toBe(false)
    expect(SESSION_CHOICES).toEqual([5, 10, 15, 20])
  })
})
