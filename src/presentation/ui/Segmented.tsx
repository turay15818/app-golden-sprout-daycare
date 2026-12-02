import React from 'react'
import { Pressable, View } from 'react-native'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { Text } from './Text'

export function Segmented<T extends string>({ options, value, onChange }: { options: ReadonlyArray<{ value: T; label: string }>; value: T; onChange: (v: T) => void }) {
  const { c } = useTheme()
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: c.surface3, borderRadius: radius.pill, padding: 3 }}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)}
            style={{ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, backgroundColor: on ? c.surface : 'transparent', paddingHorizontal: space[2] }}>
            <Text variant="subhead" weight={on ? '600' : '500'} color={on ? 'ink' : 'muted'}>{o.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}
