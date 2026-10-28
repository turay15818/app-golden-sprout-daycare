import React, { useCallback, useMemo, useState } from 'react'
import { StatusBar } from 'react-native'
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context'
import { buildContainer } from './src/app/container'
import { AppNavigation } from './src/app/navigation'
import { ThemeProvider, useTheme } from './src/presentation/design/theme'
import { AppStateProvider, useApp } from './src/presentation/state/AppState'
import { OfflineBanner } from './src/presentation/components/OfflineBanner'
import { Splash } from './src/presentation/ui/Splash'

function Shell() {
  const { scheme } = useTheme()
  const { booting } = useApp()
  const [splashGone, setSplashGone] = useState(false)
  const done = useCallback(() => setSplashGone(true), [])
  return (
    <>
      <StatusBar barStyle={splashGone ? (scheme === 'dark' ? 'light-content' : 'dark-content') : 'light-content'} />
      <AppNavigation />
      <OfflineBanner />
      {splashGone ? null : <Splash ready={!booting} onDone={done} />}
    </>
  )
}

// Composition root: one container, theme that follows the phone, session state, navigation.
export default function App({ initialMetrics }: { initialMetrics?: Metrics } = {}) {
  const container = useMemo(buildContainer, [])
  return (
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <ThemeProvider store={container.themeStore}>
        <AppStateProvider container={container}>
          <Shell />
        </AppStateProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  )
}
