import React from 'react'
import { Pressable, View } from 'react-native'
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../presentation/design/theme'
import { useApp } from '../presentation/state/AppState'
import { useChatBadge } from '../presentation/state/useChatBadge'
import { shadow, space } from '../presentation/design/tokens'
import { Icon, type IconName } from '../presentation/ui/Icon'
import { Text } from '../presentation/ui/Text'
const tabs: Record<string, { label: string; icon: IconName }> = {
  TodayTab: { label: 'Today', icon: 'sun' },
  LearnTab: { label: 'Learn', icon: 'graduation-cap' },
  CalendarTab: { label: 'Calendar', icon: 'calendar-days' },
  MessagesTab: { label: 'Chat', icon: 'message-circle' },
  FeesTab: { label: 'Fees', icon: 'wallet' },
  MoreTab: { label: 'More', icon: 'ellipsis' },
  // staff
  Today: { label: 'Today', icon: 'sun' },
  Room: { label: 'Room', icon: 'users' },
  Day: { label: 'Day', icon: 'file-text' },
  Pickup: { label: 'Pickup', icon: 'qr-code' },
  Children: { label: 'Children', icon: 'baby' },
  Fees: { label: 'Fees', icon: 'wallet' },
  Messages: { label: 'Chat', icon: 'message-circle' },
  More: { label: 'More', icon: 'ellipsis' },
}

// A floating pill. The selected tab expands to show its name; the others stay as icons so five tabs fit without crowding.
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const { c, scheme } = useTheme()
  const insets = useSafeAreaInsets()
  const { container, session, children } = useApp()
  const unread = useChatBadge(container, session?.audience === 'staff', children, state.index)
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom, 10) + 2, paddingHorizontal: space[4] }}>
      <View style={[{ flexDirection: 'row', alignItems: 'center', height: 68, borderRadius: 34, padding: 6, gap: 4, backgroundColor: scheme === 'dark' ? c.surface2 : c.surface, borderWidth: 1, borderColor: c.line }, shadow.float]}>
        {state.routes.map((route, index) => {
          const meta = tabs[route.name]
          const focused = state.index === index
          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params)
          }
          return (
            <Pressable key={route.key} accessibilityRole="tab" accessibilityLabel={meta.label} accessibilityState={{ selected: focused }} onPress={onPress}
              style={{ flex: focused ? 2.5 : 1, height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], backgroundColor: focused ? c.brand : 'transparent' }}>
              <Icon name={meta.icon} size={22} color={focused ? 'onBrand' : 'muted'} stroke={focused ? 2.2 : 1.8} />
              {focused ? <Text variant="subhead" weight="700" lines={1} style={{ color: c.onBrand }}>{meta.label}</Text> : null}
              {meta.label === 'Chat' && unread > 0 && !focused ? (
                <View accessibilityLabel={`${unread} unread`} style={{ position: 'absolute', top: 4, right: 8, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: c.berry }}>
                  <Text variant="caption" weight="700" style={{ color: c.onBrand }}>{unread > 9 ? '9+' : String(unread)}</Text>
                </View>
              ) : null}
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
