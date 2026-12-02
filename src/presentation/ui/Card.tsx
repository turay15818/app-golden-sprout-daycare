import React, { type ReactNode } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { useTheme } from '../design/theme'
import { radius, space, type ColorName } from '../design/tokens'

type Props = { tone?: ColorName; padded?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode }

export function Card({ tone = 'surface', padded = true, style, children }: Props) {
  const { c } = useTheme()
  return (
    <View style={[{ backgroundColor: c[tone], borderRadius: radius.md, padding: padded ? space[4] : 0, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }, style]}>
      {children}
    </View>
  )
}
