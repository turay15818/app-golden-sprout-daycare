import React, { useState } from 'react'
import { View } from 'react-native'
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native'
import type { RootParams } from '../../app/routes'
import { formatMoney } from '../../domain/billing/Money'
import type { RsvpAnswer } from '../../domain/calendar/CalendarEvent'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { longDate } from '../format/format'
import { eventLook, eventTime } from '../mappers/events'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Icon, type IconName } from '../ui/Icon'
import { Badge } from '../ui/Pill'
import { Screen } from '../ui/Screen'
import { ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

const DAY = 86_400_000

export function EventScreen() {
  const { c } = useTheme()
  const navigation = useNavigation()
  const { params } = useRoute<RouteProp<RootParams, 'Event'>>()
  const { container, child } = useApp()
  const now = container.clock.now()
  const state = useAsync(() => (child ? container.listEvents.execute(child.id, new Date(now.getTime() - 30 * DAY), new Date(now.getTime() + 120 * DAY)) : Promise.resolve([])), [container, child?.id])
  const [busy, setBusy] = useState<RsvpAnswer | null>(null)
  const [override, setOverride] = useState<RsvpAnswer | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [queued, setQueued] = useState(false)
  const event = state.data?.find((e) => e.id === params.eventId)

  if (state.loading) return <Screen onBack={() => navigation.goBack()} title="Event" plain><Loading /></Screen>
  if (state.error || !event || !child) return <Screen onBack={() => navigation.goBack()} title="Event" plain><ErrorState message={state.error ?? 'We could not find that event.'} onRetry={state.reload} /></Screen>

  const look = eventLook[event.kind]
  const answer = override ?? event.answer
  const respond = async (a: RsvpAnswer) => {
    setBusy(a); setError(null)
    const r = await container.respondToEvent.execute(event, child.id, a)
    setBusy(null)
    if (r.ok) { setOverride(a); setQueued(r.value === 'queued') } else setError(r.error.message)
  }
  const rows: ReadonlyArray<{ icon: IconName; text: string }> = [
    { icon: 'calendar', text: event.start.toDateString() === event.end.toDateString() ? longDate(event.start) : `${longDate(event.start)} to ${longDate(event.end)}` },
    { icon: 'clock', text: eventTime(event) },
    ...(event.where ? [{ icon: 'map-pin' as const, text: event.where }] : []),
    ...(event.cost ? [{ icon: 'banknote' as const, text: `${formatMoney(event.cost)} per child, added to your next invoice` }] : []),
  ]

  return (
    <Screen onBack={() => navigation.goBack()} closeInstead title={look.label} gap={space[5]}>
      <View style={{ gap: space[3] }}>
        <Badge icon={look.icon} tone={look.tone} size={64} />
        <Text variant="title1" accessibilityRole="header">{event.title}</Text>
      </View>
      <Card padded={false}>
        {rows.map((r, i) => (
          <View key={r.text} style={{ flexDirection: 'row', gap: space[3], alignItems: 'center', padding: space[4], borderBottomWidth: i === rows.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
            <Icon name={r.icon} size={20} color="brand" />
            <Text variant="body" style={{ flex: 1 }}>{r.text}</Text>
          </View>
        ))}
      </Card>
      {event.detail ? <Text variant="body" color="muted">{event.detail}</Text> : null}
      {event.bring && event.bring.length > 0 ? (
        <View style={{ gap: space[2] }}>
          <Text variant="headline">Please bring</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>{event.bring.map((b) => <Chip key={b} tone="brand" icon="backpack" label={b} />)}</View>
        </View>
      ) : null}

      {event.needsReply ? (
        <View style={{ gap: space[3], padding: space[4], borderRadius: radius.lg, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }}>
          <Text variant="title3">{answer ? (queued ? 'Saved. We will send it when you are back online' : 'Thank you, we have your reply') : `Can ${child.firstName} come?`}</Text>
          {event.replyBy && !answer ? <Text variant="footnote" color="muted">Please reply by {event.replyBy.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}.</Text> : null}
          <Button label={event.kind === 'meeting' ? "Yes, I'll be there" : `Yes, ${child.firstName} can come`} variant={answer === 'going' ? 'primary' : 'tonal'} icon={answer === 'going' ? 'circle-check' : undefined} loading={busy === 'going'} onPress={() => void respond('going')} />
          <Button label="No, not this time" variant={answer === 'not_going' ? 'primary' : 'plain'} loading={busy === 'not_going'} onPress={() => void respond('not_going')} />
          {error ? <Text variant="footnote" color="berry">{error}</Text> : null}
        </View>
      ) : null}
    </Screen>
  )
}
