import React from 'react'
import { View } from 'react-native'
import { useTheme } from '../design/theme'
import { Text } from './Text'

export function Avatar({ label, size = 44, tone = 'brandTint' }: { label: string; size?: number; tone?: 'brandTint' | 'sunSoft' | 'berrySoft' | 'leafSoft' }) {
  const { c } = useTheme()
  const fg = tone === 'sunSoft' ? c.ink : tone === 'berrySoft' ? c.berry : tone === 'leafSoft' ? c.leaf : c.brandStrong
  return (
    <View accessibilityElementsHidden style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c[tone], alignItems: 'center', justifyContent: 'center' }}>
      <Text variant="subhead" weight="700" style={{ color: fg, fontSize: size * 0.36 }}>{label}</Text>
    </View>
  )
}
