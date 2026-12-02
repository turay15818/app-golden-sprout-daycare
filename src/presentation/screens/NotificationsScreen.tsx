import React, { useEffect, useState } from 'react'
import { Switch, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { categories, defaultPrefs, type NotificationCategory, type NotificationPrefs } from '../../domain/notifications/NotificationPrefs'
import { useTheme } from '../design/theme'
import { space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useOutbox } from '../state/useOutbox'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Group } from '../ui/Rows'
import { Screen, Section } from '../ui/Screen'
import { Text } from '../ui/Text'

export function NotificationsScreen() {
  const { c } = useTheme()
  const navigation = useNavigation()
  const { container } = useApp()
  const { waiting, online } = useOutbox(container)
  const [prefs, setPrefs] = useState<NotificationPrefs>(defaultPrefs)
  useEffect(() => { void container.notifications.load().then(setPrefs) }, [container])
  const toggle = async (id: NotificationCategory, on: boolean) => setPrefs(await container.notifications.set(prefs, id, on))

  return (
    <Screen onBack={() => navigation.goBack()} title="Alerts and connection" gap={space[5]}>
      <Section title="What we tell you about">
        <Group>
          {categories.map((cat) => (
            <View key={cat.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4] }}>
              <View style={{ flex: 1 }}>
                <Text variant="body" weight="600">{cat.title}</Text>
                <Text variant="footnote" color="muted">{cat.detail}</Text>
              </View>
              {cat.locked ? <Chip tone="brand" icon="lock" label="Always on" /> : (
                <Switch value={prefs[cat.id]} onValueChange={(v) => void toggle(cat.id, v)} accessibilityLabel={cat.title} trackColor={{ true: c.brand, false: c.surface3 }} />
              )}
            </View>
          ))}
        </Group>
        <Text variant="footnote" color="muted">Safety alerts cannot be switched off, so you always hear about an incident, a fever or a pickup problem. These choices are saved on this phone. Push delivery is switched on once the nursery server is connected.</Text>
      </Section>

      <Section title="Connection">
        <Card style={{ gap: space[3] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
            <View style={{ flex: 1 }}>
              <Text variant="body" weight="600">Work offline</Text>
              <Text variant="footnote" color="muted">Try it: replies, health confirmations and signatures are saved on the phone and sent when the signal returns.</Text>
            </View>
            <Switch value={!online} onValueChange={(v) => container.connectivity.set(!v)} accessibilityLabel="Work offline" trackColor={{ true: c.brand, false: c.surface3 }} />
          </View>
          <Chip tone={waiting > 0 ? 'sun' : 'leaf'} icon={waiting > 0 ? 'clock' : 'circle-check'} label={waiting > 0 ? `${waiting} waiting to send` : 'Everything is sent'} />
        </Card>
      </Section>
    </Screen>
  )
}
