import React from 'react'
import { ActivityIndicator, View } from 'react-native'
import { useTheme } from '../design/theme'
import { space } from '../design/tokens'
import { Button } from './Button'
import { Icon, type IconName } from './Icon'
import { Text } from './Text'

export function Loading({ label = 'Loading' }: { label?: string }) {
  const { c } = useTheme()
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} style={{ paddingVertical: space[12], alignItems: 'center' }}>
      <ActivityIndicator color={c.brand} />
    </View>
  )
}

export function Empty({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  const { c } = useTheme()
  return (
    <View style={{ alignItems: 'center', gap: space[2], paddingVertical: space[10], paddingHorizontal: space[6] }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.brandTint, alignItems: 'center', justifyContent: 'center', marginBottom: space[2] }}>
        <Icon name={icon} size={30} color="brand" />
      </View>
      <Text variant="title3" align="center">{title}</Text>
      <Text variant="subhead" color="muted" align="center">{body}</Text>
    </View>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={{ alignItems: 'center', gap: space[4], paddingVertical: space[10], paddingHorizontal: space[6] }}>
      <Icon name="cloud-off" size={36} color="faint" />
      <Text variant="subhead" color="muted" align="center">{message}</Text>
      <Button label="Try again" variant="tonal" full={false} onPress={onRetry} />
    </View>
  )
}
