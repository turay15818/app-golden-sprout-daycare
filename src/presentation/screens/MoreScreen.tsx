import React from 'react'
import { Alert, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { ageLabel, fullName, initials } from '../../domain/child/Child'
import { useTheme, type ThemeMode } from '../design/theme'
import { space } from '../design/tokens'
import { ChildSwitcher } from '../components/ChildSwitcher'
import { useApp } from '../state/AppState'
import { Avatar } from '../ui/Avatar'
import { Card } from '../ui/Card'
import { Group, Row } from '../ui/Rows'
import { Screen, Section } from '../ui/Screen'
import { Segmented } from '../ui/Segmented'
import { Text } from '../ui/Text'

const modes: ReadonlyArray<{ value: ThemeMode; label: string }> = [{ value: 'system', label: 'Match phone' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]

export function MoreScreen() {
  const { mode, setMode } = useTheme()
  const { container, child, session, signOut } = useApp()
  const navigation = useNavigation()
  const now = container.clock.now()

  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'You will need your email and password to sign back in.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ])

  return (
    <Screen tab title="More" eyebrow="Family and settings" gap={space[5]}>
      <ChildSwitcher />
      {child ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[4] }}>
          <Avatar label={initials(child)} size={56} />
          <View style={{ flex: 1 }}>
            <Text variant="title3">{fullName(child)}</Text>
            <Text variant="subhead" color="muted">{child.room.name} · {ageLabel(child, now)}</Text>
            <Text variant="footnote" color="muted">Key carer: {child.keyCarer.name}</Text>
            {child.allergies.length > 0 ? <Text variant="footnote" color="berry">Allergy: {child.allergies.join(', ')}</Text> : null}
          </View>
        </Card>
      ) : null}

      <Section title="For your child">
        <Group>
          <Row icon="book-heart" title={`${child?.firstName ?? 'Their'}'s story`} detail="Milestones and weekly notes" onPress={() => navigation.navigate('Story')} />
          <Row icon="stethoscope" title="Health and safety" detail="Incidents, medicine, immunisations" onPress={() => navigation.navigate('Health')} />
          <Row icon="salad" title="Meals and naps" detail="Menu, allergens and routine trends" onPress={() => navigation.navigate('Insights')} />
          <Row icon="images" title="Moments" detail="Photos and videos from the room" onPress={() => navigation.navigate('Moments')} />
          <Row icon="id-card" title={`${child?.firstName ?? 'Their'}'s ID card`} detail="The school card, front and back" onPress={() => navigation.navigate('IdCard')} />
          <Row icon="qr-code" title="Pickup pass" detail="Show this at the door" onPress={() => navigation.navigate('PickupPass')} />
          <Row icon="shield-check" title="Who can collect" detail="Approved adults and the door password" onPress={() => navigation.navigate('Collectors')} />
          <Row icon="calendar-x" title="Report an absence" detail="Tell the room before they plan the day" onPress={() => navigation.navigate('Absence')} />
        </Group>
      </Section>

      <Section title="Appearance">
        <Segmented options={modes} value={mode} onChange={setMode} />
        <Text variant="footnote" color="muted">Match phone follows your iPhone or Android setting, including automatic night mode.</Text>
      </Section>

      <Section title="Account">
        <Group>
          <Row icon="bell-ring" title="Alerts and connection" detail="Notifications and offline mode" onPress={() => navigation.navigate('Notifications')} />
          <Row icon="shield-check" title="Sign-in and security" detail="Password, Face ID, your devices" onPress={() => navigation.navigate('Security')} />
          <Row icon="smartphone" title="Signed in as" value={session?.guardian.name ?? ''} />
          <Row icon="log-out" title="Sign out" tone="berry" onPress={confirmSignOut} />
        </Group>
      </Section>
    </Screen>
  )
}
