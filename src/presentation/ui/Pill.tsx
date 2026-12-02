import React from 'react'
import { View } from 'react-native'
import { useTheme } from '../design/theme'
import { radius } from '../design/tokens'
import { Icon, type IconName } from './Icon'

type Tone = 'brand' | 'sun' | 'berry' | 'leaf' | 'neutral'

// Round icon badge tinted by tone. Used for event kinds, quick actions and list leading icons.
export function Badge({ icon, tone = 'brand', size = 44 }: { icon: IconName; tone?: Tone; size?: number }) {
  const { c } = useTheme()
  const look = { brand: [c.brandTint, c.brand], sun: [c.sunSoft, c.ink], berry: [c.berrySoft, c.berry], leaf: [c.leafSoft, c.leaf], neutral: [c.surface2, c.muted] }[tone]
  return (
    <View accessibilityElementsHidden style={{ width: size, height: size, borderRadius: size * 0.36 > radius.sm ? radius.sm : size * 0.36, backgroundColor: look[0], alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={size * 0.5} color={look[1]} />
    </View>
  )
}
