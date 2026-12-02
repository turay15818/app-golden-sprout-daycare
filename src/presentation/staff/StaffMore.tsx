import React, { useEffect, useState } from 'react'
import { Alert, Image, View } from 'react-native'
import type { PhotoSource } from '../../domain/school/School'
import { useTheme, type ThemeMode } from '../design/theme'
import { space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { Group, Row } from '../ui/Rows'
import { Screen, Section } from '../ui/Screen'
import { Segmented } from '../ui/Segmented'
import { Text } from '../ui/Text'

const modes: ReadonlyArray<{ value: ThemeMode; label: string }> = [{ value: 'system', label: 'Match phone' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]
export const roleLabel = { owner: 'Owner', manager: 'Manager', frontdesk: 'Front desk', teacher: 'Teacher' } as const

/** The person's own ID card, front and back, as the front desk saved it from the portal. */
function MyCard() {
  const { container } = useApp()
  const [cards, setCards] = useState<ReadonlyArray<PhotoSource> | null | undefined>(undefined)
  useEffect(() => {
    let live = true
    Promise.all([container.school.cardSource('front'), container.school.cardSource('back')])
      .then((c) => { if (live) setCards(c.every(Boolean) ? (c as PhotoSource[]) : null) }).catch(() => { if (live) setCards(null) })
    return () => { live = false }
  }, [container])
  if (cards === undefined) return <Text variant="footnote" color="muted">Loading your card…</Text>
  if (!cards) return <Text variant="footnote" color="muted">Your card is not ready yet. Ask the front desk to save it.</Text>
  return (
    <View style={{ gap: space[3] }}>
      {cards.map((c, i) => <Image key={i} accessibilityLabel={i ? 'ID card, back' : 'ID card, front'} accessibilityIgnoresInvertColors source={{ uri: c.uri, headers: c.headers }} resizeMode="contain" style={{ width: '100%', aspectRatio: 85.6 / 54, borderRadius: 12 }} />)}
    </View>
  )
}

export function StaffMore() {
  const { mode, setMode } = useTheme()
  const { session, signOut } = useApp()
  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'You will need your email and password to sign back in.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ])
  return (
    <Screen tab title="More" eyebrow={session?.role ? roleLabel[session.role] : 'Staff'} gap={space[5]}>
      <Section title="Appearance">
        <Segmented options={modes} value={mode} onChange={setMode} />
        <Text variant="footnote" color="muted">Match phone follows your phone's light or dark setting.</Text>
      </Section>
      <Section title="My ID card"><MyCard /></Section>
      <Section title="Account">
        <Group>
          <Row icon="smartphone" title="Signed in as" value={session?.guardian.name ?? ''} />
          <Row icon="log-out" title="Sign out" tone="berry" onPress={confirmSignOut} />
        </Group>
      </Section>
    </Screen>
  )
}
