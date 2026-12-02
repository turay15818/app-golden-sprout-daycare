import React from 'react'
import { Pressable, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { GOAL_CHOICES, games, SESSION_CHOICES } from '../../domain/learning/Learning'
import { useTheme } from '../design/theme'
import { fonts, radius, space } from '../design/tokens'
import { ChildSwitcher } from '../components/ChildSwitcher'
import { gameLook } from '../kids/look'
import { areaLook } from './StoryScreen'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Icon } from '../ui/Icon'
import { Badge } from '../ui/Pill'
import { Rings } from '../ui/Rings'
import { Screen, Section } from '../ui/Screen'
import { Switch } from 'react-native'
import { Segmented } from '../ui/Segmented'
import { ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

export function LearnScreen() {
  const { c, scheme } = useTheme()
  const navigation = useNavigation()
  const { container, child } = useApp()
  const state = useAsync(() => (child ? container.getLearning.execute(child) : Promise.resolve(null)), [container, child?.id])
  const home = state.data
  const bg = scheme === 'dark' ? c.surface2 : c.brand
  const fg = scheme === 'dark' ? c.ink : c.onBrand
  const sub = scheme === 'dark' ? c.muted : 'rgba(255,255,255,0.82)'
  const first = child?.firstName ?? 'your child'

  return (
    <Screen tab title="Learn" eyebrow="Play and practise" refreshing={state.refreshing} onRefresh={state.refresh} gap={space[5]}>
      <ChildSwitcher />
      {state.loading && !home ? <Loading /> : null}
      {state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : null}
      {child && home ? (
        <>
          <View style={{ backgroundColor: bg, borderRadius: radius.lg, padding: space[5], gap: space[4], overflow: 'hidden' }}>
            <Rings width={420} height={240} cx={330} cy={30} scale={0.5} />
            <View style={{ gap: 4 }}>
              <Text variant="footnote" weight="700" style={{ color: sub, textTransform: 'uppercase', letterSpacing: 1 }}>Kid Mode</Text>
              <Text variant="title1" style={{ color: fg, fontFamily: fonts.displayBold }}>{first} can play and learn</Text>
              <Text variant="subhead" style={{ color: sub }}>Counting, colours, shapes, letters and memory. Made for ages 1 to 5, with no reading needed.</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: space[6] }}>
              <Stat n={home.stars} label="stars" fg={fg} sub={sub} />
              <Stat n={home.wordsKnown} label="words known" fg={fg} sub={sub} />
              <Stat n={home.report.streak} label="day streak" fg={fg} sub={sub} />
            </View>
            <Button label={`Hand the phone to ${first}`} variant="sun" icon="gamepad-2" onPress={() => navigation.navigate('Kids')} />
            <Button label="Open Name it (words and pictures)" variant="tonal" icon="volume-2" onPress={() => navigation.navigate('Kids', { words: true })} />
          </View>

          <Card style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
            <Icon name="shield-check" size={22} color="leaf" />
            <Text variant="footnote" color="muted" style={{ flex: 1 }}>No ads, no links, no chat and nothing to buy. A grown-up sum is needed to leave, and stars stay on this phone.</Text>
          </Card>

          <Section title={`${first}'s week`}>
            <Card style={{ gap: space[4] }}>
              <View style={{ gap: 6 }} accessible accessibilityLabel={`Today's goal: ${Math.min(home.report.todayStars, home.report.goal)} of ${home.report.goal} stars`}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text variant="subhead" weight="600">Today's goal</Text>
                  <Text variant="subhead" color={home.report.goalMet ? 'leaf' : 'muted'} weight="600">{Math.min(home.report.todayStars, home.report.goal)} of {home.report.goal} stars{home.report.goalMet ? ' ✓' : ''}</Text>
                </View>
                <View style={{ height: 10, borderRadius: 5, backgroundColor: c.surface3, overflow: 'hidden' }}>
                  <View style={{ width: `${Math.min(1, home.report.todayStars / home.report.goal) * 100}%`, height: 10, borderRadius: 5, backgroundColor: home.report.goalMet ? c.leaf : c.sun }} />
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: space[3] }}>
                <Tile icon="flame" label="Day streak" value={String(home.report.streak)} tone="sun" />
                <Tile icon="calendar-days" label="Days played" value={`${home.report.activeDays} of 7`} tone="brand" />
                <Tile icon="star" label="Stars" value={String(home.report.stars)} tone="berry" />
              </View>
              {home.report.rounds === 0 ? <Text variant="subhead" color="muted">No rounds yet this week. Ten minutes of Kid Mode a day is plenty.</Text> : null}
              {home.report.bestSkill ? <Text variant="subhead">Strongest at <Text variant="subhead" weight="700">{games[home.report.bestSkill].title.toLowerCase()}</Text> ({areaLook[games[home.report.bestSkill].area].label.toLowerCase()}).</Text> : null}
            </Card>
            <Card style={{ gap: space[3] }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text variant="headline">Words {first} knows</Text>
                <Text variant="subhead" color="muted">{home.wordsKnown} of {home.wordsTotal}</Text>
              </View>
              {home.report.known.length > 0 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>{home.report.known.slice(0, 18).map((w) => <Chip key={w.id} tone="leaf" label={`${w.glyph} ${w.text}`} />)}</View> : <Text variant="subhead" color="muted">As {first} plays Listen and tap, the words they get right first time appear here.</Text>}
              {home.report.learning.length > 0 ? (
                <View style={{ gap: space[2] }}>
                  <Text variant="footnote" color="muted" weight="600" style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>Still learning</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>{home.report.learning.slice(0, 12).map((w) => <Chip key={w.id} tone="sun" label={`${w.glyph} ${w.text}`} />)}</View>
                </View>
              ) : null}
              {home.report.tip ? <View style={{ flexDirection: 'row', gap: space[2], padding: space[3], borderRadius: radius.sm, backgroundColor: c.sunSoft }}><Icon name="sparkles" size={18} color="ink" /><Text variant="footnote" style={{ color: c.ink, flex: 1 }}>{home.report.tip}</Text></View> : null}
            </Card>
          </Section>

          <Section title="This week at nursery">
            <Card style={{ gap: space[3] }}>
              <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
                <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.sunSoft, alignItems: 'center', justifyContent: 'center' }}><Text variant="title1">{home.theme.glyph}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text variant="footnote" color="muted" weight="600" style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>Our theme</Text>
                  <Text variant="title3">{home.theme.title}</Text>
                </View>
              </View>
              <Text variant="subhead" color="muted">{home.theme.blurb}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>{home.theme.words.map((w) => <Chip key={w} tone="brand" label={w} />)}</View>
            </Card>
          </Section>

          <Section title="Play together">
            <Card padded={false}>
              {home.games.map((g, i) => {
                const look = gameLook[g.id]
                return (
                  <Pressable key={g.id} accessibilityRole="button" accessibilityLabel={`${g.title}, level ${g.level}, ${g.best} of 3 stars`} onPress={() => navigation.navigate('Kids', { game: g.id })}
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.line, backgroundColor: pressed ? c.surface2 : 'transparent' })}>
                    <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: look.bg, alignItems: 'center', justifyContent: 'center' }}><Text variant="title2">{look.glyph}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text variant="body" weight="600">{g.title}</Text>
                      <Text variant="footnote" color="muted">{areaLook[games[g.id].area].label} · Level {g.level}{g.plays ? ` · played ${g.plays}×` : ''}</Text>
                    </View>
                    <Text variant="footnote">{'⭐'.repeat(g.best)}{'☆'.repeat(3 - g.best)}</Text>
                    <Icon name="chevron-right" size={20} color="faint" />
                  </Pressable>
                )
              })}
            </Card>
            <Text variant="footnote" color="muted">Playing with {first} counts for more than playing alone. Ask them to tell you what they see.</Text>
          </Section>

          <Section title="Try at home">
            {home.activities.map((a) => {
              const look = areaLook[a.area]
              return (
                <Card key={a.id} style={{ gap: space[3], borderColor: a.done ? c.leaf : c.line }}>
                  <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text variant="headline">{a.title}</Text>
                      <Text variant="footnote" color="muted">{a.minutes} minutes · {a.materials}</Text>
                    </View>
                    <Chip tone={look.tone} icon={look.icon} label={look.label.split(' ')[0] ?? ''} />
                  </View>
                  <Text variant="subhead">{a.how}</Text>
                  <Button label={a.done ? 'Done. Well done!' : 'We did this'} variant={a.done ? 'primary' : 'tonal'} icon={a.done ? 'circle-check' : undefined}
                    onPress={() => { void container.toggleHomeActivity.execute(child, a.id).then(state.refresh) }} />
                </Card>
              )
            })}
          </Section>

          <Section title="Sound and goals">
            <Card style={{ gap: space[4] }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                <View style={{ flex: 1 }}>
                  <Text variant="body" weight="600">Voice</Text>
                  <Text variant="footnote" color="muted">Says each question and the name of every picture. Uses the phone's own voice, so it works without internet.</Text>
                </View>
                <Switch value={home.settings.sound} onValueChange={(v) => { void container.changeKidsSettings.execute({ sound: v }).then((r) => { if (r.ok) container.narrator.setEnabled(r.value.sound); state.refresh() }) }} accessibilityLabel="Voice" trackColor={{ true: c.brand, false: c.surface3 }} />
              </View>
              <View style={{ gap: space[2] }}>
                <Text variant="body" weight="600">Daily goal</Text>
                <Segmented options={GOAL_CHOICES.map((g) => ({ value: String(g), label: `${g} stars` }))} value={String(home.settings.dailyGoal)} onChange={(v) => { void container.changeKidsSettings.execute({ dailyGoal: Number(v) as 3 | 5 | 10 }).then(state.refresh) }} />
              </View>
            </Card>
          </Section>

          <Section title="Screen time">
            <Segmented options={SESSION_CHOICES.map((m) => ({ value: String(m), label: `${m} min` }))} value={String(home.settings.sessionMinutes)} onChange={(v) => { void container.setSessionLength.execute(Number(v)).then(state.refresh) }} />
            <Text variant="footnote" color="muted">Kid Mode calls a break after this long. Only a grown-up can add more time.</Text>
          </Section>
        </>
      ) : null}
    </Screen>
  )
}

function Tile({ icon, label, value, tone }: { icon: 'flame' | 'calendar-days' | 'star'; label: string; value: string; tone: 'sun' | 'brand' | 'berry' }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
      <Badge icon={icon} tone={tone} size={40} />
      <Text variant="title3">{value}</Text>
      <Text variant="caption" color="muted" align="center">{label}</Text>
    </View>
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
