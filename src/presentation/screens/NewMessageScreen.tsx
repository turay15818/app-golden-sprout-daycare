import React, { useState } from 'react'
import { TextInput } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { Button } from '../ui/Button'
import { Screen } from '../ui/Screen'
import { Text } from '../ui/Text'

/** A new conversation with the nursery about one child. The room team and the office both read it. */
export function NewMessageScreen() {
  const { c } = useTheme()
  const navigation = useNavigation()
  const { container, child } = useApp()
  const [subject, setSubject] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const send = async () => {
    if (!child) return
    setBusy(true); setError(null)
    try {
      const r = await container.startThread.execute(child.id, subject, text)
      if (!r.ok) { setError(r.error.message); return }
      navigation.goBack()
      navigation.navigate('Thread', { threadId: r.value, title: 'The nursery' })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send. Please try again.')
    } finally { setBusy(false) }
  }

  const field = { borderRadius: radius.md, backgroundColor: c.surface2, color: c.ink, fontSize: 17, paddingHorizontal: space[4], paddingVertical: 12 } as const
  return (
    <Screen onBack={() => navigation.goBack()} title="Message the teacher">
      <Text variant="subhead" color="muted">About {child?.firstName ?? 'your child'}. {child ? `${child.keyCarer.name} and the room team` : 'The room team'} and the office will see this and reply here.</Text>
      <TextInput value={subject} onChangeText={setSubject} placeholder="Title, for example: Early pickup on Friday" placeholderTextColor={c.faint} accessibilityLabel="Title" maxLength={120} style={field} returnKeyType="next" />
      <TextInput value={text} onChangeText={setText} placeholder="Write your message" placeholderTextColor={c.faint} accessibilityLabel="Message" multiline maxLength={1000} style={[field, { minHeight: 140, textAlignVertical: 'top' }]} />
      {error ? <Text variant="footnote" color="berry">{error}</Text> : null}
      <Button label="Send" icon="send" loading={busy} disabled={!subject.trim() || !text.trim()} onPress={() => void send()} />
    </Screen>
  )
}
