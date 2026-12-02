export type ThemeMode = 'light' | 'dark' | 'system'

// Device preference port. Implemented in infrastructure (AsyncStorage); presentation only sees this interface.
export interface ThemePreferenceStore {
  read(): Promise<ThemeMode | null>
  write(mode: ThemeMode): Promise<void>
}
