import React, { useEffect, useState } from 'react'
import { AppState, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../design/theme'
import { radius, shadow, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { Icon } from '../ui/Icon'
import { TAB_BAR_SPACE } from '../ui/Screen'
import { Text } from '../ui/Text'

/** Sends register changes saved while offline: when the app opens, comes to the front, and every 20 seconds. Says what is waiting, and what could not be applied. */
export function StaffQueueBanner() {
  const { c } = useTheme()
  const { container } = useApp()
  const insets = useSafeAreaInsets()
  const desk = container.school
  const [, bump] = useState(0)
  useEffect(() => {
    const off = desk.subscribe(() => bump((n) => n + 1))
    const go = () => { desk.flush().catch(() => undefined) }
    go()
    const t = setInterval(go, 20_000)
    const s = AppState.addEventListener('change', (st) => { if (st === 'active') go() })
    return () => { off(); clearInterval(t); s.remove() }
  }, [desk])

  const waiting = desk.waiting()
  const problem = desk.problems()[0]
  if (!waiting && !problem) return null
  const text = problem ?? `${waiting} ${waiting === 1 ? 'change is' : 'changes are'} saved on this phone and will send when there is a signal.`
  return (
    <Pressable accessibilityRole={problem ? 'button' : 'text'} accessibilityLiveRegion="polite" accessibilityLabel={problem ? `${text} Tap to dismiss.` : text} onPress={problem ? () => desk.clearProblems() : undefined}
      style={[{ position: 'absolute', left: space[4], right: space[4], bottom: TAB_BAR_SPACE + insets.bottom - 6, flexDirection: 'row', alignItems: 'center', gap: space[2], backgroundColor: problem ? c.berry : c.ink, paddingHorizontal: space[4], paddingVertical: space[3], borderRadius: radius.pill }, shadow.pop]}>
      <Icon name={problem ? 'triangle-alert' : 'wifi-off'} size={18} color={c.bg} />
      <View style={{ flex: 1 }}><Text variant="footnote" weight="600" style={{ color: c.bg }} lines={3}>{text}</Text></View>
    </Pressable>
  )
}
