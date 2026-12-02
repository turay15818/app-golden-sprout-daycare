import React from 'react'
import { View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { InsightsView } from '../../application/careUseCases'
import type { DayRoutine } from '../../domain/insights/Insights'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { sameDay } from '../format/format'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Icon } from '../ui/Icon'
import { Badge } from '../ui/Pill'
import { Screen, Section } from '../ui/Screen'
import { ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

const mealLabel = { breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Snack' } as const
const dayLetter = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'narrow' })
const weekday = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'long' })

export function InsightsScreen() {
  const navigation = useNavigation()
  const { container, child } = useApp()
  const state = useAsync(() => (child ? container.getInsights.execute(child) : Promise.resolve(null)), [container, child?.id])
  return (
    <Screen onBack={() => navigation.goBack()} title="Meals and naps" gap={space[5]} refreshing={state.refreshing} onRefresh={state.refresh}>
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : null}
      {child && state.data ? <Body view={state.data} first={child.firstName} allergies={child.allergies} /> : null}
    </Screen>
  )
}

function Body({ view, first, allergies }: { view: InsightsView; first: string; allergies: ReadonlyArray<string> }) {
  const { c } = useTheme()
  const { container } = useApp()
  const now = container.clock.now()
  const today = view.menu.find((d) => sameDay(d.date, now)) ?? view.menu[0]
  const clashesToday = today ? today.items.filter((i) => i.clash.length > 0) : []
  return (
    <>
      {view.trends.length > 0 ? view.trends.map((t) => (
        <Card key={t.message} tone="sunSoft" style={{ flexDirection: 'row', gap: space[3], borderColor: c.sun }}>
          <Badge icon={t.kind === 'nap' ? 'moon' : 'utensils'} tone="sun" size={44} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="headline" style={{ color: c.ink }}>{t.kind === 'nap' ? 'Sleep is changing' : 'Appetite is changing'}</Text>
            <Text variant="subhead" style={{ color: c.ink }}>{t.message}</Text>
          </View>
        </Card>
      )) : (
        <Card tone="leafSoft" style={{ flexDirection: 'row', gap: space[3], alignItems: 'center', borderColor: c.leaf }}>
          <Badge icon="circle-check" tone="leaf" size={44} />
          <Text variant="subhead" style={{ color: c.ink, flex: 1 }}>{first}'s sleep and eating are steady. We will tell you if that changes.</Text>
        </Card>
      )}

      <Section title="Sleep, last two weeks">
        <Card style={{ gap: space[3] }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space[2] }}>
            <Text variant="number">{view.averageNap}</Text>
            <Text variant="subhead" color="muted">minutes a day on average</Text>
          </View>
          <Bars days={view.routine} value={(d) => d.napMinutes} max={120} color={c.brand} label={(d) => `${d.napMinutes} minutes`} />
        </Card>
      </Section>

      <Section title="Eating, last two weeks">
        <Card style={{ gap: space[3] }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space[2] }}>
            <Text variant="number">{Math.round((view.averageEating / 3) * 100)}%</Text>
            <Text variant="subhead" color="muted">of each meal eaten on average</Text>
          </View>
          <Bars days={view.routine} value={(d) => d.ate} max={3} color={c.leaf} label={(d) => `${Math.round((d.ate / 3) * 100)} percent eaten`} />
        </Card>
      </Section>

      <Section title="This week's menu">
        {allergies.length > 0 ? (
          <Card tone={clashesToday.length ? 'berrySoft' : 'surface'} style={{ flexDirection: 'row', gap: space[3], alignItems: 'center', borderColor: clashesToday.length ? c.berry : c.line }}>
            <Icon name={clashesToday.length ? 'shield-alert' : 'shield-check'} size={22} color={clashesToday.length ? 'berry' : 'leaf'} />
            <Text variant="subhead" style={{ flex: 1 }}>{clashesToday.length ? `Today's menu has ${clashesToday.map((i) => i.clash.join(', ')).join(' and ')}. The kitchen is flagged for ${first}'s allergy (${allergies.join(', ')}).` : `Nothing on today's menu clashes with ${first}'s allergy (${allergies.join(', ')}).`}</Text>
          </Card>
        ) : null}
        {view.menu.map((d) => {
          const isToday = sameDay(d.date, now)
          return (
            <Card key={d.date.toISOString()} padded={false} style={{ borderColor: isToday ? c.brand : c.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space[4], paddingBottom: space[2] }}>
                <Text variant="headline">{weekday(d.date)}</Text>
                {isToday ? <Chip tone="brand" label="Today" /> : null}
              </View>
              {d.items.map((i, k) => (
                <View key={i.meal} accessible accessibilityLabel={`${mealLabel[i.meal]}: ${i.name}${i.clash.length ? `. Contains ${i.clash.join(', ')}, flagged for ${first}` : ''}`}
                  style={{ paddingHorizontal: space[4], paddingVertical: space[3], gap: 4, borderTopWidth: 1, borderTopColor: c.line, marginTop: k === 0 ? space[1] : 0 }}>
                  <Text variant="footnote" color="muted" weight="600" style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>{mealLabel[i.meal]}</Text>
                  <Text variant="body">{i.name}</Text>
                  {i.allergens.length > 0 ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[1] }}>
                      {i.allergens.map((a) => <Chip key={a} tone={i.clash.includes(a) ? 'berry' : 'neutral'} icon={i.clash.includes(a) ? 'triangle-alert' : undefined} label={`Contains ${a}`} />)}
                    </View>
                  ) : null}
                </View>
              ))}
            </Card>
          )
        })}
      </Section>
    </>
  )
}

function Bars({ days, value, max, color, label }: { days: ReadonlyArray<DayRoutine>; value: (d: DayRoutine) => number; max: number; color: string; label: (d: DayRoutine) => string }) {
  const { c } = useTheme()
  const H = 96
  return (
    <View accessible accessibilityLabel={`Chart of the last ${days.length} days`} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: H + 22 }}>
      {days.map((d) => (
        <View key={d.date.toISOString()} accessibilityLabel={d.present ? label(d) : 'Not at nursery'} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <View style={{ height: H, justifyContent: 'flex-end', width: '100%' }}>
            <View style={{ height: d.present ? Math.max(4, (value(d) / max) * H) : 4, borderRadius: radius.sm / 3, backgroundColor: d.present ? color : c.line }} />
          </View>
          <Text variant="caption" color="faint">{dayLetter(d.date)}</Text>
        </View>
      ))}
    </View>
  )
}
