import React from 'react'
import { View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { DevelopmentArea } from '../../domain/development/Development'
import { ageLabel, fullName } from '../../domain/child/Child'
import { useTheme } from '../design/theme'
import { fonts, radius, space } from '../design/tokens'
import { relativeDay } from '../format/format'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Icon, type IconName } from '../ui/Icon'
import { Badge } from '../ui/Pill'
import { Rings } from '../ui/Rings'
import { Screen, Section } from '../ui/Screen'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

export const areaLook: Record<DevelopmentArea, { label: string; icon: IconName; tone: 'brand' | 'sun' | 'berry' | 'leaf' }> = {
  language: { label: 'Talking and listening', icon: 'message-circle', tone: 'brand' },
  movement: { label: 'Moving and balance', icon: 'footprints', tone: 'leaf' },
  social: { label: 'Friends and feelings', icon: 'users', tone: 'berry' },
  creative: { label: 'Making and creating', icon: 'palette', tone: 'sun' },
  selfCare: { label: 'Doing it myself', icon: 'sparkles', tone: 'brand' },
  thinking: { label: 'Thinking and exploring', icon: 'brain', tone: 'leaf' },
}

export function StoryScreen() {
  const { c, scheme } = useTheme()
  const navigation = useNavigation()
  const { container, child } = useApp()
  const now = container.clock.now()
  const state = useAsync(() => (child ? container.getStory.execute(child.id) : Promise.resolve(null)), [container, child?.id])
  const story = state.data
  const bg = scheme === 'dark' ? c.surface2 : c.brand
  const fg = scheme === 'dark' ? c.ink : c.onBrand
  const sub = scheme === 'dark' ? c.muted : 'rgba(255,255,255,0.8)'

  return (
    <Screen onBack={() => navigation.goBack()} title={child ? `${child.firstName}'s story` : 'Story'} gap={space[5]} refreshing={state.refreshing} onRefresh={state.refresh}>
      {state.loading && !story ? <Loading /> : null}
      {state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : null}
      {child && story ? (
        <>
          <View style={{ backgroundColor: bg, borderRadius: radius.lg, padding: space[5], gap: space[4], overflow: 'hidden' }}>
            <Rings width={420} height={240} cx={320} cy={230} scale={0.5} />
            <View>
              <Text variant="footnote" style={{ color: sub }}>{fullName(child)} · {ageLabel(child, now)}</Text>
              <Text variant="title1" style={{ color: fg, fontFamily: fonts.displayBold }}>Growing every day</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: space[6] }}>
              <Stat n={story.milestones.length} label="milestones" fg={fg} sub={sub} />
              <Stat n={story.firsts} label="first times" fg={fg} sub={sub} />
              <Stat n={story.thisMonth} label="this month" fg={fg} sub={sub} />
            </View>
          </View>

          {story.note ? (
            <Card tone="sunSoft" style={{ gap: space[3], borderColor: c.sun }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
                <Icon name="sticky-note" size={18} color="ink" />
                <Text variant="footnote" weight="700" style={{ color: c.ink, textTransform: 'uppercase', letterSpacing: 1 }}>This week from {story.note.staffName.split(' ')[0]}</Text>
              </View>
              <Text variant="callout" style={{ color: c.ink, fontFamily: fonts.displayRegular, lineHeight: 24 }}>{story.note.text}</Text>
            </Card>
          ) : null}

          <Section title="Learning this term">
            <Card padded={false}>
              {story.areas.map((a, i) => {
                const look = areaLook[a.area]
                const pct = Math.min(1, a.achieved / Math.max(1, a.target))
                const color = { brand: c.brand, sun: c.sun, berry: c.berry, leaf: c.leaf }[look.tone]
                return (
                  <View key={a.area} accessible accessibilityLabel={`${look.label}, ${a.achieved} of ${a.target} milestones`} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderBottomWidth: i === story.areas.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
                    <Badge icon={look.icon} tone={look.tone} size={40} />
                    <View style={{ flex: 1, gap: 6 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text variant="subhead" weight="600">{look.label}</Text>
                        <Text variant="footnote" color="muted">{a.achieved} of {a.target}</Text>
                      </View>
                      <View style={{ height: 8, borderRadius: 4, backgroundColor: c.surface3, overflow: 'hidden' }}>
                        <View style={{ width: `${pct * 100}%`, height: 8, borderRadius: 4, backgroundColor: color }} />
                      </View>
                    </View>
                  </View>
                )
              })}
            </Card>
          </Section>

          <Section title="Milestones">
            {story.milestones.length === 0 ? (
              <Card><Empty icon="book-heart" title="The story starts here" body={`${child.firstName}'s first milestone will appear as soon as the room team records it.`} /></Card>
            ) : (
              <View style={{ paddingLeft: space[2] }}>
                {story.milestones.map((m, i) => {
                  const look = areaLook[m.area]
                  const last = i === story.milestones.length - 1
                  return (
                    <View key={m.id} accessible accessibilityLabel={`${relativeDay(m.achievedAt, now)}. ${m.title}${m.firstTime ? '. A first.' : ''}`} style={{ flexDirection: 'row', gap: space[4] }}>
                      <View style={{ alignItems: 'center', width: 20 }}>
                        <View style={{ width: 14, height: 14, borderRadius: 7, marginTop: 4, backgroundColor: m.firstTime ? c.sun : c.brand, borderWidth: 3, borderColor: c.bg }} />
                        {!last ? <View style={{ flex: 1, width: 2, backgroundColor: c.line }} /> : null}
                      </View>
                      <View style={{ flex: 1, paddingBottom: space[5], gap: 4 }}>
                        <Text variant="footnote" color="muted">{relativeDay(m.achievedAt, now)} · {look.label}</Text>
                        <Text variant="headline">{m.title}</Text>
                        {m.note ? <Text variant="subhead" color="muted">{m.note}</Text> : null}
                        {m.firstTime ? <Chip tone="sun" icon="star" label="A first!" /> : null}
                      </View>
                    </View>
                  )
                })}
              </View>
            )}
          </Section>
        </>
      ) : null}
    </Screen>
  )
}

function Stat({ n, label, fg, sub }: { n: number; label: string; fg: string; sub: string }) {
  return (
    <View accessible accessibilityLabel={`${n} ${label}`}>
      <Text variant="number" style={{ color: fg }}>{n}</Text>
      <Text variant="caption" style={{ color: sub }}>{label}</Text>
    </View>
  )
}
