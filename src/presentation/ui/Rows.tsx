import React, { type ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { Icon, type IconName } from './Icon'
import { Text } from './Text'

// Inset grouped list: rounded container, hairline separators, chevron when the row navigates.
export function Group({ children }: { children: ReactNode }) {
  const { c } = useTheme()
  const items = React.Children.toArray(children)
  return (
    <View style={{ backgroundColor: c.surface, borderRadius: radius.md, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>
      {items.map((child, i) => (
        <View key={i}>
          {child}
          {i < items.length - 1 ? <View style={{ height: 1, backgroundColor: c.line, marginLeft: space[4] + 36 + space[3] }} /> : null}
        </View>
      ))}
    </View>
  )
}

type RowProps = {
  icon: IconName
  title: string
  detail?: string
  value?: string
  onPress?: () => void
  tone?: 'brand' | 'berry'
  trailing?: ReactNode
}

export function Row({ icon, title, detail, value, onPress, tone = 'brand', trailing }: RowProps) {
  const { c } = useTheme()
  const bg = tone === 'berry' ? c.berrySoft : c.brandTint
  const body = (
    <View style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingVertical: space[3] }}>
      <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={20} color={tone} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="body" color={tone === 'berry' ? 'berry' : 'ink'}>{title}</Text>
        {detail ? <Text variant="footnote" color="muted">{detail}</Text> : null}
      </View>
      {value ? <Text variant="subhead" color="muted">{value}</Text> : null}
      {trailing}
      {onPress ? <Icon name="chevron-right" size={22} color="faint" /> : null}
    </View>
  )
  if (!onPress) return body
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={detail ? `${title}, ${detail}` : title} onPress={onPress} style={({ pressed }) => ({ backgroundColor: pressed ? c.surface2 : 'transparent' })}>
      {body}
    </Pressable>
  )
}
