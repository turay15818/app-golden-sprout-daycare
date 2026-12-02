import AsyncStorage from '@react-native-async-storage/async-storage'
import { defaultKidsSettings, emptyProgress, gameIds, SESSION_CHOICES, type KidsSettings, type LearningProgress, type LearningStore } from '../../domain/learning/Learning'

const progressKey = (childId: string) => `learning.progress.v1.${childId}`
const SETTINGS = 'learning.settings.v1'

export class AsyncStorageLearningStore implements LearningStore {
  async progress(childId: string): Promise<LearningProgress> {
    try {
      const raw = await AsyncStorage.getItem(progressKey(childId))
      if (!raw) return emptyProgress()
      const p = JSON.parse(raw) as Partial<LearningProgress>
      const base = emptyProgress()
      // Merge over the defaults so an app update that adds a game never breaks saved progress.
      return { stars: p.stars ?? 0, homeDone: p.homeDone ?? [], words: p.words ?? {}, days: p.days ?? {}, games: Object.fromEntries(gameIds.map((g) => [g, { ...base.games[g], ...(p.games?.[g] ?? {}) }])) as LearningProgress['games'] }
    } catch { return emptyProgress() }
  }
  async saveProgress(childId: string, p: LearningProgress) { await AsyncStorage.setItem(progressKey(childId), JSON.stringify(p)) }
  async settings(): Promise<KidsSettings> {
    try {
      const raw = await AsyncStorage.getItem(SETTINGS)
      const s = raw ? (JSON.parse(raw) as Partial<KidsSettings>) : {}
      const merged = { ...defaultKidsSettings, ...s }
      return (SESSION_CHOICES as ReadonlyArray<number>).includes(merged.sessionMinutes) ? merged : defaultKidsSettings
    } catch { return defaultKidsSettings }
  }
  async saveSettings(s: KidsSettings) { await AsyncStorage.setItem(SETTINGS, JSON.stringify(s)) }
}
