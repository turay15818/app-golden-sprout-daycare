import React from 'react'
import { View } from 'react-native'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { Icon, type IconName } from './Icon'
import { Text } from './Text'

type Tone = 'brand' | 'sun' | 'leaf' | 'berry' | 'neutral'

export function Chip({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const { c } = useTheme()
  const look = {
    brand: { bg: c.brandTint, fg: c.brandStrong },
    sun: { bg: c.sunSoft, fg: c.ink },
    leaf: { bg: c.leafSoft, fg: c.leaf },
    berry: { bg: c.berrySoft, fg: c.berry },
    neutral: { bg: c.surface2, fg: c.muted },
  }[tone]
  return (
    <View accessible accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: space[1], backgroundColor: look.bg, paddingHorizontal: space[3], paddingVertical: 6, borderRadius: radius.pill }}>
      {icon ? <Icon name={icon} size={14} color={look.fg} stroke={2.2} /> : null}
      <Text variant="footnote" weight="600" style={{ color: look.fg }}>{label}</Text>
    </View>
  )
}

