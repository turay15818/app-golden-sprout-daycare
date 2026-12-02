import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Command, OutboxStore } from '../../domain/outbox/Outbox'

const KEY = 'outbox.v1'

export class AsyncStorageOutboxStore implements OutboxStore {
  async load(): Promise<ReadonlyArray<Command>> {
    try { const raw = await AsyncStorage.getItem(KEY); return raw ? (JSON.parse(raw) as Command[]) : [] } catch { return [] }
  }
  async save(commands: ReadonlyArray<Command>) { await AsyncStorage.setItem(KEY, JSON.stringify(commands)) }
}
