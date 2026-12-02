import React, { useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { awaitingReply, occursOn, type EventForChild } from '../../domain/calendar/CalendarEvent'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { ChildSwitcher } from '../components/ChildSwitcher'
import { eventLook, eventTime } from '../mappers/events'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Icon } from '../ui/Icon'
import { Badge } from '../ui/Pill'
import { Screen, Section } from '../ui/Screen'
import { ErrorState } from '../ui/States'
import { Text } from '../ui/Text'

const DAY = 86_400_000
const weekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()
const monthLabel = (d: Date) => d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

// Monday-first grid of 6 weeks, so the grid never changes height when the month changes.
function gridFor(month: Date): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const offset = (first.getDay() + 6) % 7
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset)
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
}

export function CalendarScreen() {
  const { c } = useTheme()
  const { container, child } = useApp()
  const navigation = useNavigation()
  const now = container.clock.now()
  const [month, setMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1))
  const [selected, setSelected] = useState(() => new Date(now.getFullYear(), now.getMonth(), now.getDate()))
  const grid = useMemo(() => gridFor(month), [month])
  const from = grid[0]
  const to = new Date(grid[41].getTime() + DAY - 1)
  const state = useAsync(() => (child ? container.listEvents.execute(child.id, from, to) : Promise.resolve([])), [container, child?.id, from.getTime()])
  const events = state.data ?? []
  const dayEvents = events.filter((e) => occursOn(e, selected))
  const pending = events.filter((e) => awaitingReply(e, now))
  const upcoming = events.filter((e) => e.start.getTime() > selected.getTime() + DAY - 1).slice(0, 4)
  const shift = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1))

  return (
    <Screen tab title="Calendar" eyebrow="Term planner" refreshing={state.refreshing} onRefresh={state.refresh} gap={space[5]}>
      <ChildSwitcher />
      {state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : null}

      <Card padded={false} style={{ paddingBottom: space[2] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space[3], paddingLeft: space[4] }}>
          <Text variant="title3" accessibilityRole="header">{monthLabel(month)}</Text>
          <View style={{ flexDirection: 'row', gap: space[1] }}>
            <Step icon="chevron-left" label="Previous month" onPress={() => shift(-1)} />
            <Step icon="chevron-right" label="Next month" onPress={() => shift(1)} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', paddingHorizontal: space[2] }}>
          {weekdays.map((w, i) => <View key={i} style={{ flex: 1, alignItems: 'center', paddingBottom: 6 }}><Text variant="caption" color="faint" weight="700">{w}</Text></View>)}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: space[2] }}>
          {grid.map((d) => {
            const inMonth = d.getMonth() === month.getMonth()
            const isSel = sameDay(d, selected)
            const isToday = sameDay(d, now)
            const kinds = events.filter((e) => occursOn(e, d)).map((e) => eventLook[e.kind].tone).slice(0, 3)
            return (
              <Pressable key={d.getTime()} accessibilityRole="button" accessibilityLabel={`${d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}${kinds.length ? `, ${kinds.length} ${kinds.length === 1 ? 'event' : 'events'}` : ''}`} accessibilityState={{ selected: isSel }} onPress={() => { setSelected(d); if (!inMonth) setMonth(new Date(d.getFullYear(), d.getMonth(), 1)) }}
                style={{ width: `${100 / 7}%`, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: isSel ? c.brand : 'transparent', borderWidth: isToday && !isSel ? 1.5 : 0, borderColor: c.brand }}>
                  <Text variant="callout" weight={isSel || isToday ? '700' : '500'} style={{ color: isSel ? c.onBrand : inMonth ? c.ink : c.faint, fontVariant: ['tabular-nums'] }}>{d.getDate()}</Text>
                </View>
                <View style={{ position: 'absolute', bottom: 1, flexDirection: 'row', gap: 3 }}>
                  {kinds.map((k, i) => <View key={i} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: { brand: c.brand, sun: c.sun, berry: c.berry, leaf: c.leaf, neutral: c.faint }[k] }} />)}
                </View>
              </Pressable>
            )
          })}
        </View>
      </Card>

      {pending.length > 0 ? (
        <Section title="Needs your reply">
          <View style={{ gap: space[3] }}>{pending.map((e) => <EventRow key={e.id} e={e} now={now} onPress={() => navigation.navigate('Event', { eventId: e.id })} />)}</View>
        </Section>
      ) : null}

      <Section title={selected.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}>
        {dayEvents.length === 0 ? (
          <Card><View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}><Badge icon="sun" tone="neutral" /><Text variant="subhead" color="muted" style={{ flex: 1 }}>A regular day. Nothing special planned.</Text></View></Card>
        ) : (
          <View style={{ gap: space[3] }}>{dayEvents.map((e) => <EventRow key={e.id} e={e} now={now} onPress={() => navigation.navigate('Event', { eventId: e.id })} />)}</View>
        )}
      </Section>

      {upcoming.length > 0 ? (
        <Section title="After that">
          <View style={{ gap: space[3] }}>{upcoming.map((e) => <EventRow key={e.id} e={e} now={now} showDate onPress={() => navigation.navigate('Event', { eventId: e.id })} />)}</View>
        </Section>
      ) : null}
    </Screen>
  )
}

function Step({ icon, label, onPress }: { icon: 'chevron-left' | 'chevron-right'; label: string; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.surface3 : c.surface2 })}>
      <Icon name={icon} size={20} />
    </Pressable>
  )
}

export function EventRow({ e, now, onPress, showDate }: { e: EventForChild; now: Date; onPress: () => void; showDate?: boolean }) {
  const { c } = useTheme()
  const look = eventLook[e.kind]
  const waiting = awaitingReply(e, now)
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${e.title}, ${look.label}, ${eventTime(e)}${waiting ? ', needs your reply' : ''}`} onPress={onPress}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.md, backgroundColor: c.surface, borderWidth: 1, borderColor: waiting ? c.sun : c.line }}>
        <Badge icon={look.icon} tone={look.tone} size={48} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="headline" lines={2}>{e.title}</Text>
          <Text variant="footnote" color="muted">{showDate ? `${e.start.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · ` : ''}{eventTime(e)}</Text>
          {waiting ? <View style={{ marginTop: 4 }}><Chip tone="sun" icon="bell" label={e.replyBy ? `Reply by ${e.replyBy.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}` : 'Needs your reply'} /></View> : e.answer ? <View style={{ marginTop: 4 }}><Chip tone={e.answer === 'going' ? 'leaf' : 'neutral'} icon={e.answer === 'going' ? 'circle-check' : 'x'} label={e.answer === 'going' ? 'You said yes' : 'You said no'} /></View> : null}
        </View>
        <Icon name="chevron-right" size={20} color="faint" />
      </View>
    </Pressable>
  )
}
