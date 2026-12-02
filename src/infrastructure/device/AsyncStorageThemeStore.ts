import AsyncStorage from '@react-native-async-storage/async-storage'
import type { ThemeMode, ThemePreferenceStore } from '../../domain/shared/ThemePreferenceStore'

const KEY = 'theme.mode'

export class AsyncStorageThemeStore implements ThemePreferenceStore {
  async read(): Promise<ThemeMode | null> {
    try { const v = await AsyncStorage.getItem(KEY); return v === 'light' || v === 'dark' || v === 'system' ? v : null } catch { return null }
  }
  async write(mode: ThemeMode) { try { await AsyncStorage.setItem(KEY, mode) } catch { /* preference is a convenience, never load-bearing */ } }
}
