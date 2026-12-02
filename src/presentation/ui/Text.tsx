import React, { type ReactNode } from 'react'
import { Text as RNText, type StyleProp, type TextStyle } from 'react-native'
import { useTheme } from '../design/theme'
import { type ColorName, type TypeStyle, type } from '../design/tokens'

type Props = {
  variant?: TypeStyle
  color?: ColorName
  weight?: TextStyle['fontWeight']
  align?: TextStyle['textAlign']
  lines?: number
  style?: StyleProp<TextStyle>
  children: ReactNode
  accessibilityRole?: 'header' | 'text'
}

// The only text component. Sizes come from the type scale and follow Dynamic Type; colour comes from the theme.
export function Text({ variant = 'body', color = 'ink', weight, align, lines, style, children, accessibilityRole }: Props) {
  const { c } = useTheme()
  return (
    <RNText
      accessibilityRole={accessibilityRole}
      numberOfLines={lines}
      maxFontSizeMultiplier={variant === 'number' || variant === 'largeTitle' ? 1.3 : 1.8}
      style={[type[variant], { color: c[color] }, weight ? { fontWeight: weight } : null, align ? { textAlign: align } : null, style]}
    >
      {children}
    </RNText>
  )
}
