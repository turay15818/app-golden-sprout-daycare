import AsyncStorage from '@react-native-async-storage/async-storage'
import type { QueueStore, QueuedAction } from '../../domain/school/OfflineQueue'

const KEY = 'staffQueue.v1'

export class AsyncStorageQueueStore implements QueueStore {
  async load(): Promise<ReadonlyArray<QueuedAction>> {
    try { const raw = await AsyncStorage.getItem(KEY); return raw ? (JSON.parse(raw) as QueuedAction[]) : [] } catch { return [] }
  }
  async save(items: ReadonlyArray<QueuedAction>) { await AsyncStorage.setItem(KEY, JSON.stringify(items)) }
}
