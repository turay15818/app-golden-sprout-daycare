import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useColorScheme } from 'react-native'
import { colors, type Colors, type Scheme } from './tokens'
import type { ThemeMode, ThemePreferenceStore } from '../../domain/shared/ThemePreferenceStore'


type ThemeValue = {
  scheme: Scheme
  mode: ThemeMode
  c: Colors
  setMode: (m: ThemeMode) => void
}

const ThemeContext = createContext<ThemeValue | null>(null)

/*
  Follows the phone by default. A person can pin light or dark in Settings; the choice is persisted through a
  domain-level store interface so the presentation layer never touches AsyncStorage directly.
*/
export function ThemeProvider({ store, children }: { store: ThemePreferenceStore; children: ReactNode }) {
  const system = useColorScheme() ?? 'light'
  const [mode, setModeState] = useState<ThemeMode>('system')

  useEffect(() => {
    let alive = true
    store.read().then((m) => { if (alive && m) setModeState(m) })
    return () => { alive = false }
  }, [store])

  const setMode = useCallback((m: ThemeMode) => { setModeState(m); void store.write(m) }, [store])
  const scheme: Scheme = mode === 'system' ? system : mode
  const value = useMemo<ThemeValue>(() => ({ scheme, mode, c: colors[scheme], setMode }), [scheme, mode, setMode])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeValue {
  const v = useContext(ThemeContext)
  if (!v) throw new Error('useTheme must be used inside ThemeProvider')
  return v
}
export type { ThemeMode }
