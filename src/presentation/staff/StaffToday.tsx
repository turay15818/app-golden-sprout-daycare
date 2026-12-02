import React, { useCallback } from 'react'
import { Pressable, View } from 'react-native'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import type { Dashboard } from '../../domain/school/School'
import { space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Badge } from '../ui/Pill'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Screen, Section } from '../ui/Screen'
import { ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

const Stat = ({ label, value, tone }: { label: string; value: number; tone?: 'berry' | 'leaf' | 'brand' }) => (
  <Card style={{ flex: 1, minWidth: '44%', gap: 2 }}>
    <Text variant="number" color={tone ?? 'ink'}>{value}</Text>
    <Text variant="footnote" color="muted">{label}</Text>
  </Card>
)
const time = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

/** The owner's and manager's first screen: how the day is going, room by room, and what needs them. */
export function StaffToday() {
  const { container, session } = useApp()
  const navigation = useNavigation()
  const d = useAsync<Dashboard>(() => container.school.dashboard(), [container])
  useFocusEffect(useCallback(() => { const t = setInterval(d.refresh, 30_000); return () => clearInterval(t) }, [d.refresh]))
  const first = session?.guardian.name.split(' ')[0] ?? ''
  const t = d.data?.totals

  return (
    <Screen tab title="Today" eyebrow={first ? `Hello, ${first}` : 'The school'} refreshing={d.refreshing} onRefresh={d.refresh} gap={space[5]}>
      {d.loading && !d.data ? <Loading /> : d.error && !d.data ? <ErrorState message={d.error} onRetry={d.reload} /> : d.data && t ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
            <Stat label="In the building" value={t.inBuilding} tone="leaf" />
            <Stat label="Still to arrive" value={t.notArrived} tone="brand" />
            <Stat label="Absent" value={t.absent} tone={t.absent ? 'berry' : undefined} />
            <Stat label="Collected" value={t.collected} />
          </View>

          {d.data.attention.length ? (
            <Section title="Needs you">
              {d.data.attention.slice(0, 6).map((a, i) => <Card key={i} tone={a.severity === 'high' ? 'berrySoft' : 'sunSoft'}><Text variant="subhead">{a.text}</Text></Card>)}
            </Section>
          ) : null}

          <Section title="Rooms">
            {d.data.rooms.map((r) => (
              <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={`${r.name}, ${r.inBuilding} in`} onPress={() => navigation.navigate('StaffRoster', { roomId: r.id, title: r.name })}>
                <Card style={{ gap: space[3] }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                    <Badge icon="users" tone={r.ratioMet === false ? 'berry' : 'brand'} />
                    <View style={{ flex: 1 }}>
                      <Text variant="headline">{r.name}</Text>
                      <Text variant="footnote" color="muted" lines={1}>{r.team.length ? r.team.join(', ') : 'No carer assigned'}</Text>
                    </View>
                    <Text variant="title3">{r.inBuilding}<Text variant="subhead" color="muted"> / {r.enrolled}</Text></Text>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
                    {r.notArrived ? <Chip label={`${r.notArrived} to come`} /> : null}
                    {r.absent ? <Chip label={`${r.absent} absent`} tone="berry" /> : null}
                    {r.ratioMet === false ? <Chip label={`Ratio ${r.ratioLabel}`} tone="berry" icon="triangle-alert" /> : null}
                  </View>
                </Card>
              </Pressable>
            ))}
          </Section>

          {d.data.medicine.some((m) => !m.given) ? (
            <Section title="Medicine today">
              {d.data.medicine.filter((m) => !m.given).slice(0, 5).map((m, i) => (
                <Card key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                  <Badge icon="pill" tone={m.consent ? 'sun' : 'berry'} />
                  <View style={{ flex: 1 }}><Text variant="headline">{m.child}</Text><Text variant="footnote" color="muted">{m.name} · {m.dose} · {m.schedule}</Text></View>
                  {!m.consent ? <Chip label="No consent" tone="berry" /> : null}
                </Card>
              ))}
            </Section>
          ) : null}

          {d.data.feed.length ? (
            <Section title="Just now">
              {d.data.feed.slice(0, 8).map((f, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: space[3] }}>
                  <Text variant="footnote" color="muted" style={{ width: 44 }}>{time(f.at)}</Text>
                  <Text variant="subhead" style={{ flex: 1 }}>{f.child} {f.kind === 'in' ? 'arrived' : f.kind === 'out' ? 'was collected' : 'is absent'}{f.detail ? ` · ${f.detail}` : ''}</Text>
                </View>
              ))}
            </Section>
          ) : null}
        </>
      ) : null}
    </Screen>
  )
}
