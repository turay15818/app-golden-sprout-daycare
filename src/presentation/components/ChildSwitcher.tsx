import React from 'react'
import { Pressable, View } from 'react-native'
import { initials } from '../../domain/child/Child'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { Avatar } from '../ui/Avatar'
import { Text } from '../ui/Text'

// Shown only for families with more than one child. Selecting a child re-scopes every tab.
export function ChildSwitcher() {
  const { c } = useTheme()
  const { children, child, selectChild } = useApp()
  if (children.length < 2) return null
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: space[2] }}>
      {children.map((k) => {
        const on = k.id === child?.id
        return (
          <Pressable key={k.id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`${k.firstName}, ${k.room.name}`} onPress={() => selectChild(k.id)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], paddingVertical: 6, paddingLeft: 6, paddingRight: space[4], minHeight: 44, borderRadius: radius.pill, backgroundColor: on ? c.brand : c.surface, borderWidth: 1, borderColor: on ? c.brand : c.line }}>
            <Avatar label={initials(k)} size={32} tone={on ? 'sunSoft' : 'brandTint'} />
            <Text variant="subhead" weight="600" style={{ color: on ? c.onBrand : c.ink }}>{k.firstName}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}
