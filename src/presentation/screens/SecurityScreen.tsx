import React, { useState } from 'react'
import { Alert, Switch, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTheme } from '../design/theme'
import { space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Group, Row } from '../ui/Rows'
import { Screen, Section } from '../ui/Screen'
import { Loading } from '../ui/States'
import { Text } from '../ui/Text'
import { TextInput } from 'react-native'

const when = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

export function SecurityScreen() {
  const navigation = useNavigation()
  const { c } = useTheme()
  const { container, session } = useApp()
  const bio = useAsync(() => container.account.biometric(), [container])
  const devices = useAsync(() => container.account.devices(), [container])
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const label = bio.data?.kind === 'face' ? 'Face ID' : 'Fingerprint'
  const toggle = async (on: boolean) => {
    const done = await container.account.setBiometric(on)
    if (!done) Alert.alert(`${label} did not turn on`, 'Check that a face or finger is set up in the phone’s settings, then try again.')
    bio.reload()
  }
  const end = (id: string, name: string) => Alert.alert('Sign out that device?', `${name} will be signed out straight away.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign out', style: 'destructive', onPress: () => void container.account.endDevice(id).then((r) => { if (!r.ok) Alert.alert('Could not sign it out', r.error.message); devices.reload() }) },
  ])
  const change = async () => {
    setBusy(true); setMsg(null)
    const r = await container.account.changePassword(session?.guardian.email ?? '', current, next, again)
    setBusy(false)
    if (!r.ok) { setMsg({ ok: false, text: r.error.message }); return }
    setCurrent(''); setNext(''); setAgain(''); setMsg({ ok: true, text: 'Password changed. Your other devices were signed out.' }); devices.reload()
  }
  const input = (value: string, set: (t: string) => void, label: string, done?: () => void) => (
    <TextInput value={value} onChangeText={set} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder={label} placeholderTextColor={c.faint} accessibilityLabel={label} returnKeyType={done ? 'go' : 'next'} onSubmitEditing={done}
      textContentType={label === 'Current password' ? 'password' : 'newPassword'} style={{ height: 52, paddingHorizontal: space[4], borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, color: c.ink, fontSize: 16 }} />
  )

  return (
    <Screen onBack={() => navigation.goBack()} title="Sign-in and security" gap={space[5]}>
      {bio.data && bio.data.kind !== 'none' ? (
        <Section title="Lock">
          <Group>
            <Row icon="lock" title={`Unlock with ${label}`} detail="Ask for it every time the app opens" trailing={<Switch value={bio.data.on} onValueChange={(v) => void toggle(v)} trackColor={{ true: c.brand }} accessibilityLabel={`Unlock with ${label}`} />} />
          </Group>
        </Section>
      ) : null}

      <Section title="Where you are signed in">
        {devices.loading ? <Loading /> : (
          <Group>
            {(devices.data ?? []).map((d) => (
              <Row key={d.id} icon="smartphone" title={d.current ? `${d.device} (this one)` : d.device} detail={`Last used ${when(d.lastUsedAt)}`} onPress={d.current ? undefined : () => end(d.id, d.device)} trailing={d.current ? undefined : <Text variant="subhead" color="berry">Sign out</Text>} />
            ))}
          </Group>
        )}
        <Text variant="footnote" color="muted">Lost a phone? Sign it out here, or ask the nursery to switch your account off.</Text>
      </Section>

      <Section title="Change password">
        <Card style={{ gap: space[3] }}>
          {input(current, setCurrent, 'Current password')}
          {input(next, setNext, 'New password')}
          {input(again, setAgain, 'New password again', () => void change())}
          <Text variant="footnote" color="muted">At least 10 characters. Changing it signs out every other device.</Text>
          {msg ? <View accessibilityRole="alert" accessibilityLiveRegion="polite"><Text variant="footnote" color={msg.ok ? 'leaf' : 'berry'}>{msg.text}</Text></View> : null}
          <Button label="Change password" loading={busy} disabled={!current || !next || !again} onPress={() => void change()} />
        </Card>
      </Section>
      <View style={{ height: space[6] }} />
    </Screen>
  )
}
