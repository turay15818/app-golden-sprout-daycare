import React from 'react'
import { Pressable, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTheme } from '../design/theme'
import { space } from '../design/tokens'
import { ChildSwitcher } from '../components/ChildSwitcher'
import { shortStamp } from '../format/format'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Screen } from '../ui/Screen'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

const initialsOf = (name: string) => name.split(/\s+/).filter((p) => /^\p{L}/u.test(p)).map((p) => p[0]).slice(0, 2).join('').toUpperCase()

export function ThreadsScreen() {
  const { c } = useTheme()
  const { container, child } = useApp()
  const navigation = useNavigation()
  const now = container.clock.now()
  const state = useAsync(() => (child ? container.listThreads.execute(child.id) : Promise.resolve([])), [container, child?.id])

  return (
    <Screen tab title="Chat" eyebrow="Room team and office" refreshing={state.refreshing} onRefresh={state.refresh}>
      <ChildSwitcher />
      <Button label="New message" icon="plus" variant="tonal" onPress={() => navigation.navigate('NewMessage')} />
      {state.loading && !state.data ? <Loading label="Loading messages" /> : null}
      {state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : null}
      {state.data && state.data.length === 0 ? <Empty icon="message-circle" title="No messages yet" body="Send the nursery a message from here. Notices from the nursery to families show here too." /> : null}
      {state.data && state.data.length > 0 ? (
        <Card padded={false}>
          {state.data.map((t, i) => (
            <Pressable
              key={t.id}
              accessibilityRole="button"
              accessibilityLabel={`${t.recipient.name}, ${t.subject}. ${t.unread ? `${t.unread} unread. ` : ''}${t.lastMessage.text}`}
              onPress={() => navigation.navigate('Thread', { threadId: t.id, title: t.readOnly ? t.subject : t.recipient.name, readOnly: t.readOnly })}
              style={({ pressed }) => ({ flexDirection: 'row', gap: space[3], padding: space[4], minHeight: 72, backgroundColor: pressed ? c.surface2 : 'transparent', borderBottomWidth: i === state.data!.length - 1 ? 0 : 1, borderBottomColor: c.line })}
            >
              <Avatar label={initialsOf(t.recipient.name)} tone={t.recipient.kind === 'office' ? 'sunSoft' : 'brandTint'} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[2] }}>
                  <Text variant="headline" lines={1} style={{ flex: 1 }}>{t.recipient.name}</Text>
                  <Text variant="footnote" color={t.unread ? 'brand' : 'muted'}>{shortStamp(t.lastMessage.at, now)}</Text>
                </View>
                <Text variant="subhead" color="muted" lines={1}>{t.subject}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
                  <Text variant="subhead" color={t.unread ? 'ink' : 'muted'} lines={1} style={{ flex: 1 }}>{t.lastMessage.text}</Text>
                  {t.unread ? <View style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' }}><Text variant="caption" weight="700" style={{ color: c.onBrand }}>{t.unread}</Text></View> : null}
                </View>
              </View>
            </Pressable>
          ))}
        </Card>
      ) : null}
    </Screen>
  )
}
