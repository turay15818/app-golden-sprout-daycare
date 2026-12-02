import React from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../design/theme'
import { radius, shadow, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useOutbox } from '../state/useOutbox'
import { Icon } from '../ui/Icon'
import { TAB_BAR_SPACE } from '../ui/Screen'
import { Text } from '../ui/Text'

// Floats above the tab bar. Offline: says nothing is lost. Back online with a queue: says it is sending.
export function OfflineBanner() {
  const { c } = useTheme()
  const { container, session } = useApp()
  const insets = useSafeAreaInsets()
  const { waiting, online } = useOutbox(container)
  if (!session || (online && waiting === 0)) return null
  const text = !online
    ? waiting > 0 ? `You are offline. ${waiting} ${waiting === 1 ? 'change is' : 'changes are'} saved and will send soon.` : 'You are offline. You can keep reading and replying.'
    : `Sending ${waiting} saved ${waiting === 1 ? 'change' : 'changes'}…`
  return (
    <View pointerEvents="none" accessibilityLiveRegion="polite" accessibilityLabel={text}
      style={[{ position: 'absolute', left: space[4], right: space[4], bottom: TAB_BAR_SPACE + insets.bottom - 6, flexDirection: 'row', alignItems: 'center', gap: space[2], backgroundColor: c.ink, paddingHorizontal: space[4], paddingVertical: space[3], borderRadius: radius.pill }, shadow.pop]}>
      <Icon name={online ? 'refresh-cw' : 'wifi-off'} size={18} color={c.bg} />
      <Text variant="footnote" weight="600" style={{ color: c.bg, flex: 1 }} lines={2}>{text}</Text>
    </View>
  )
}
