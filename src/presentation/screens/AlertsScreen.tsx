import React, { useEffect } from 'react'
import { Image, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { relativeDay, clockTime } from '../format/format'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Card } from '../ui/Card'
import { Icon } from '../ui/Icon'
import { Screen } from '../ui/Screen'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'
import { Pressable } from 'react-native'

/** Pickup alerts and the end-of-day summary, newest first. Opening the list marks everything as seen on this phone. */
export function AlertsScreen() {
  const { c } = useTheme()
  const navigation = useNavigation()
  const { container, children } = useApp()
  const now = container.clock.now()
  const state = useAsync(async () => { const seen = await container.alerts.seenAt(); const list = await container.alerts.list(); return { list, seen } }, [container])
  useEffect(() => { if (state.data) void container.alerts.markSeen() }, [state.data, container])
  const many = children.length > 1
  const name = (id: string) => children.find((k) => k.id === id)?.firstName ?? ''

  return (
    <Screen onBack={() => navigation.goBack()} title="Alerts" refreshing={state.refreshing} onRefresh={state.refresh} gap={space[4]}>
      {state.loading && !state.data ? <Loading label="Loading alerts" /> : null}
      {state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : null}
      {state.data && state.data.list.length === 0 ? <Card><Empty icon="bell" title="Nothing yet" body="When your child is collected, or their day is summed up, it shows here." /></Card> : null}
      {state.data?.list.map((a) => {
        const fresh = a.at.getTime() > state.data!.seen
        const pickup = a.kind === 'pickup'
        return (
          <Card key={a.id} style={{ gap: space[3] }}>
            <View accessible accessibilityLabel={`${a.title}. ${a.body}. ${relativeDay(a.at, now)} ${clockTime(a.at)}`} style={{ flexDirection: 'row', gap: space[3] }}>
              <View style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pickup ? c.leafSoft : c.sunSoft }}>
                <Icon name={pickup ? 'shield-check' : 'sparkles'} size={20} color={pickup ? 'leaf' : 'ink'} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="headline">{many ? `${a.title}` : a.title}</Text>
                <Text variant="body">{a.body}</Text>
                <Text variant="footnote" color="muted">{relativeDay(a.at, now)} · {clockTime(a.at)}{many ? ` · ${name(a.childId)}` : ''}</Text>
              </View>
              {fresh ? <View accessibilityLabel="New" style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.berry, marginTop: 6 }} /> : null}
            </View>
            {a.photoUrl ? <Image accessibilityLabel={`Photo of ${name(a.childId)} today`} accessibilityIgnoresInvertColors source={{ uri: a.photoUrl }} resizeMode="cover" style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md, backgroundColor: c.surface2 }} /> : null}
          </Card>
        )
      })}
      <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Notifications')} style={{ paddingVertical: space[3] }}><Text variant="subhead" color="muted" align="center">Choose what you are told about</Text></Pressable>
    </Screen>
  )
}
