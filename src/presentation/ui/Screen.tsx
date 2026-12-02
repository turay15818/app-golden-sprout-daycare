import React, { type ReactNode } from 'react'
import { Pressable, RefreshControl, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../design/theme'
import { space } from '../design/tokens'
import { Icon } from './Icon'
import { Mark } from './Mark'
import { Text } from './Text'

export const TAB_BAR_SPACE = 104

type Props = {
  children: ReactNode
  title?: string
  eyebrow?: string
  onBack?: () => void
  closeInstead?: boolean
  right?: ReactNode
  tab?: boolean
  refreshing?: boolean
  onRefresh?: () => void
  contentStyle?: StyleProp<ViewStyle>
  gap?: number
  plain?: boolean
}

export function IconButton({ icon, label, onPress }: { icon: Parameters<typeof Icon>[0]['name']; label: string; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.surface3 : c.surface, borderWidth: 1, borderColor: c.line })}>
      <Icon name={icon} size={20} />
    </Pressable>
  )
}

// Every screen owns its header, so there is exactly one safe-area gap at the top and no native bar to leave empty space.
// Tab roots show a large title; pushed screens and sheets show a back (or close) button with a compact title.
export function Screen({ children, title, eyebrow, onBack, closeInstead, right, tab, refreshing, onRefresh, contentStyle, gap = space[4], plain }: Props) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const top = Math.max(insets.top, 12)
  const pushed = !!onBack
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {title || pushed ? (
        <View style={{ paddingTop: top, paddingHorizontal: space[4], height: top + 56, flexDirection: 'row', alignItems: 'center', gap: space[3], borderBottomWidth: 1, borderBottomColor: c.line, backgroundColor: c.bg }}>
          {pushed ? <IconButton icon={closeInstead ? 'x' : 'chevron-left'} label={closeInstead ? 'Close' : 'Back'} onPress={onBack} /> : (
            <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' }}>
              <Mark size={22} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            {!pushed && eyebrow ? <Text variant="caption" color="muted" weight="600" lines={1} style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>{eyebrow}</Text> : null}
            <Text variant="title3" lines={1} accessibilityRole="header">{title}</Text>
          </View>
          {right}
        </View>
      ) : null}
      {plain ? (
        <View style={{ flex: 1 }}>{children}</View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[{ paddingHorizontal: space[4], paddingTop: space[4], paddingBottom: (tab ? TAB_BAR_SPACE + insets.bottom : space[8] + insets.bottom), gap }, contentStyle]}
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.brand} /> : undefined}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      )}
    </View>
  )
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: space[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="title3" accessibilityRole="header">{title}</Text>
        {action}
      </View>
      {children}
    </View>
  )
}
