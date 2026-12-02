import React from 'react'
import { ActivityIndicator, Pressable, View } from 'react-native'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { Icon, type IconName } from './Icon'
import { Text } from './Text'

type Variant = 'primary' | 'sun' | 'tonal' | 'plain' | 'danger'
type Props = {
  label: string
  onPress: () => void
  variant?: Variant
  icon?: IconName
  loading?: boolean
  disabled?: boolean
  full?: boolean
  accessibilityHint?: string
}

export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, full = true, accessibilityHint }: Props) {
  const { c } = useTheme()
  const look = {
    primary: { bg: c.brand, fg: c.onBrand, border: 'transparent' },
    sun: { bg: c.sun, fg: c.onSun, border: 'transparent' },
    tonal: { bg: c.brandTint, fg: c.brandStrong, border: 'transparent' },
    plain: { bg: 'transparent', fg: c.brand, border: 'transparent' },
    danger: { bg: c.berrySoft, fg: c.berry, border: 'transparent' },
  }[variant]
  const inactive = disabled || loading
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 52,
        alignSelf: full ? 'stretch' : 'flex-start',
        borderRadius: radius.pill,
        paddingHorizontal: space[6],
        backgroundColor: look.bg,
        borderColor: look.border,
        opacity: inactive ? 0.5 : pressed ? 0.85 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        {loading ? <ActivityIndicator color={look.fg} /> : icon ? <Icon name={icon} size={20} color={variant === 'primary' ? 'onBrand' : variant === 'sun' ? 'onSun' : variant === 'danger' ? 'berry' : 'brand'} /> : null}
        <Text variant="headline" style={{ color: look.fg }}>{label}</Text>
      </View>
    </Pressable>
  )
}
