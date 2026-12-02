import React, { useCallback, useEffect, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native'
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native'
import type { RootParams } from '../../app/routes'
import type { Message } from '../../domain/messaging/Messaging'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { clockTime, relativeDay } from '../format/format'
import { useApp } from '../state/AppState'
import { Icon } from '../ui/Icon'
import { Screen } from '../ui/Screen'
import { Loading } from '../ui/States'
import { Text } from '../ui/Text'

export function ThreadScreen() {
  const { c } = useTheme()
  const navigation = useNavigation()
  const { params } = useRoute<RouteProp<RootParams, 'Thread'>>()
  const { container } = useApp()
  const now = container.clock.now()
  const [messages, setMessages] = useState<ReadonlyArray<Message> | null>(null)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    container.readThread.execute(params.threadId).then((m) => { if (alive) setMessages(m) })
    return () => { alive = false }
  }, [container, params.threadId])

  const send = useCallback(async () => {
    setSending(true); setError(null)
    const r = await container.sendMessage.execute(params.threadId, draft)
    setSending(false)
    if (r.ok) { setMessages((cur) => [...(cur ?? []), r.value]); setDraft('') } else setError(r.error.message)
  }, [container, params.threadId, draft])

  if (!messages) return <Screen plain onBack={() => navigation.goBack()} title={params.title}><Loading label="Loading conversation" /></Screen>
  const ordered = [...messages].reverse()

  return (
    <Screen plain onBack={() => navigation.goBack()} title={params.title}>
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FlatList
        inverted
        data={ordered}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: space[4], gap: space[2] }}
        keyboardDismissMode="interactive"
        renderItem={({ item }) => {
          const mine = item.from === 'guardian'
          return (
            <View accessible accessibilityLabel={`${mine ? 'You' : item.authorName}, ${relativeDay(item.at, now)} ${clockTime(item.at)}. ${item.text}`} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', gap: 2 }}>
              <View style={{ backgroundColor: mine ? c.brand : c.surface, borderWidth: mine ? 0 : 1, borderColor: c.line, borderRadius: radius.md, borderBottomRightRadius: mine ? 6 : radius.md, borderBottomLeftRadius: mine ? radius.md : 6, paddingHorizontal: space[4], paddingVertical: space[3] }}>
                <Text variant="body" style={{ color: mine ? c.onBrand : c.ink }}>{item.text}</Text>
              </View>
              <Text variant="caption" color="faint" align={mine ? 'right' : 'left'}>{mine ? '' : `${item.authorName} · `}{clockTime(item.at)}</Text>
            </View>
          )
        }}
      />
      {params.readOnly ? <Text variant="footnote" color="muted" style={{ padding: space[4] }}>This is a notice from the nursery to families. To reply, start a new message.</Text> : <>
      {error ? <Text variant="footnote" color="berry" style={{ paddingHorizontal: space[4] }}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space[2], padding: space[3], borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.surface }}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Write a message"
          placeholderTextColor={c.faint}
          multiline
          accessibilityLabel="Message"
          style={{ flex: 1, maxHeight: 120, minHeight: 44, paddingHorizontal: space[4], paddingTop: 12, paddingBottom: 12, borderRadius: 22, backgroundColor: c.surface2, color: c.ink, fontSize: 17 }}
        />
        <Pressable accessibilityRole="button" accessibilityLabel="Send message" disabled={sending || !draft.trim()} onPress={send}
          style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.brand, opacity: sending || !draft.trim() ? 0.4 : 1 }}>
          <Icon name="arrow-up" size={22} color="onBrand" />
        </Pressable>
      </View>
      </>}
    </KeyboardAvoidingView>
    </Screen>
  )
}
