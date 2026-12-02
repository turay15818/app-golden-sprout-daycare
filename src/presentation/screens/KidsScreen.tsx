import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { breakDue, games, gameIds, type GameId, type WordOutcome } from '../../domain/learning/Learning'
import { praise, welcome } from '../../domain/learning/Speech'
import type { RoundPlan, RoundResult } from '../../application/learningUseCases'
import type { RootParams } from '../../app/routes'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { GateSheet } from '../kids/GateSheet'
import { MemoryGame } from '../kids/MemoryGame'
import { QuestionGame } from '../kids/QuestionGame'
import { WordExplorer } from '../kids/WordExplorer'
import { gameLook } from '../kids/look'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { Loading } from '../ui/States'
import { Text } from '../ui/Text'

type View_ = { name: 'menu' } | { name: 'words' } | { name: 'loading'; game: GameId } | { name: 'play'; plan: RoundPlan; key: number } | { name: 'done'; plan: RoundPlan; result: RoundResult }
type Gate = null | { why: 'leave' } | { why: 'more' }

// Kid Mode: big targets, no reading needed, a voice that says every name, no links, nothing to buy.
// A grown-up sum is needed to leave, and a break is called after the chosen time.
export function KidsScreen() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const navigation = useNavigation()
  const route = useRoute<RouteProp<RootParams, 'Kids'>>()
  const { container, child } = useApp()
  const say = container.narrator
  const home = useAsync(() => (child ? container.getLearning.execute(child) : Promise.resolve(null)), [container, child?.id])
  const [view, setView] = useState<View_>(route.params?.words ? { name: 'words' } : { name: 'menu' })
  const [gate, setGate] = useState<Gate>(null)
  const [stars, setStars] = useState<number | null>(null)
  const [onBreak, setOnBreak] = useState(false)
  const [sound, setSound] = useState(true)
  const started = useRef(Date.now())
  const greeted = useRef(false)
  const minutes = home.data?.settings.sessionMinutes ?? 10
  const first = useRef(route.params?.game)
  const name = child?.firstName ?? ''

  useEffect(() => { if (home.data) { say.setEnabled(home.data.settings.sound); setSound(home.data.settings.sound) } }, [home.data, say])
  useEffect(() => () => say.stop(), [say])
  useEffect(() => {
    if (view.name === 'menu' && home.data && !greeted.current && !first.current) { greeted.current = true; const t = setTimeout(() => say.say(welcome(name)), 500); return () => clearTimeout(t) }
    return undefined
  }, [view.name, home.data, name, say])

  useEffect(() => {
    const t = setInterval(() => { if (breakDue(started.current, Date.now(), minutes)) setOnBreak(true) }, 1000)
    return () => clearInterval(t)
  }, [minutes])
  useEffect(() => { if (onBreak) say.say(`Time for a break, ${name}! Great playing.`) }, [onBreak, name, say])

  const begin = useCallback(async (game: GameId) => {
    if (!child) return
    setView({ name: 'loading', game })
    const plan = await container.startRound.execute(child, game)
    setView({ name: 'play', plan, key: Date.now() })
  }, [container, child])

  useEffect(() => { if (first.current && child) { const g = first.current; first.current = undefined; void begin(g) } }, [begin, child])

  const finish = useCallback(async (plan: RoundPlan, effort: number, outcomes: ReadonlyArray<WordOutcome> = []) => {
    if (!child) return
    const result = await container.finishRound.execute(child, plan, effort, outcomes)
    setStars(result.totalStars)
    setView({ name: 'done', plan, result })
    say.say(result.goalReached ? `${praise(name, Math.random)} You reached your goal today!` : praise(name, Math.random))
    home.reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [container, child, name, say])

  const toggleSound = async () => {
    const r = await container.changeKidsSettings.execute({ sound: !sound })
    if (r.ok) { setSound(r.value.sound); say.setEnabled(r.value.sound); if (r.value.sound) say.say('Sound on') }
  }

  const totalStars = stars ?? home.data?.stars ?? 0
  const data = home.data
  const todayStars = data?.report.todayStars ?? 0
  const goal = data?.settings.dailyGoal ?? 5
  const back = view.name !== 'menu'

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: Math.max(insets.top, 12), paddingBottom: Math.max(insets.bottom, 12), paddingHorizontal: space[4] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 52 }}>
        {back ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back to games" onPress={() => { say.stop(); setView({ name: 'menu' }) }} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.surface, borderWidth: 2, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="chevron-left" size={28} />
          </Pressable>
        ) : null}
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[2] }} accessible accessibilityLabel={`${totalStars} stars`}>
          <Text variant="title2">⭐</Text><Text variant="title2">{totalStars}</Text>
          {(data?.report.streak ?? 0) > 0 ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginLeft: space[2] }} accessible accessibilityLabel={`${data?.report.streak} day streak`}><Text variant="title3">🔥</Text><Text variant="title3">{data?.report.streak}</Text></View> : null}
        </View>
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: sound }} accessibilityLabel="Sound" onPress={() => void toggleSound()} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={sound ? 'volume-2' : 'volume-x'} size={22} color={sound ? 'brand' : 'muted'} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Grown-ups, leave Kid Mode" onPress={() => setGate({ why: 'leave' })} hitSlop={8}
          style={{ flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 44, paddingHorizontal: space[3], borderRadius: radius.pill, backgroundColor: c.surface2 }}>
          <Icon name="lock" size={16} color="muted" /><Text variant="footnote" color="muted" weight="600">Grown-ups</Text>
        </Pressable>
      </View>

      <View style={{ flex: 1 }}>
        {view.name === 'menu' ? (
          <View style={{ flex: 1, gap: space[4], paddingTop: space[3] }}>
            <View style={{ gap: 2 }}>
              <Text variant="largeTitle" accessibilityRole="header">Hi {name}! 👋</Text>
              <Text variant="title3" color="muted">What shall we play?</Text>
            </View>
            {data ? (
              <View accessible accessibilityLabel={`Today's goal: ${Math.min(todayStars, goal)} of ${goal} stars`} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text variant="footnote" color="muted" weight="600">🎯 Today's goal</Text>
                  <Text variant="footnote" color="muted" weight="600">{Math.min(todayStars, goal)} of {goal} ⭐</Text>
                </View>
                <View style={{ height: 12, borderRadius: 6, backgroundColor: c.surface3, overflow: 'hidden' }}>
                  <View style={{ width: `${Math.min(1, todayStars / goal) * 100}%`, height: 12, borderRadius: 6, backgroundColor: todayStars >= goal ? c.leaf : c.sun }} />
                </View>
              </View>
            ) : null}
            {!data ? <Loading /> : (
              <>
                <Pressable accessibilityRole="button" accessibilityLabel="Name it. Touch a picture to hear its name" onPress={() => { setView({ name: 'words' }) }}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space[4], minHeight: 92, borderRadius: radius.lg, padding: space[4], backgroundColor: '#FDBA74', opacity: pressed ? 0.85 : 1 })}>
                  <Text variant="largeTitle" style={{ fontSize: 48, lineHeight: 56 }}>🗣️</Text>
                  <View style={{ flex: 1 }}>
                    <Text variant="title3" style={{ color: '#4A2300' }}>Name it!</Text>
                    <Text variant="footnote" style={{ color: '#4A2300' }}>{data.wordsKnown} of {data.wordsTotal} words known</Text>
                  </View>
                  <Icon name="chevron-right" size={26} color="#4A2300" />
                </Pressable>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
                  {gameIds.map((id) => {
                    const look = gameLook[id]; const card = data.games.find((g) => g.id === id)
                    return (
                      <Pressable key={id} accessibilityRole="button" accessibilityLabel={`${games[id].title}. ${games[id].tagline}`} onPress={() => void begin(id)}
                        style={({ pressed }) => ({ width: '48%', flexGrow: 1, minHeight: 112, borderRadius: radius.lg, padding: space[3], justifyContent: 'space-between', backgroundColor: look.bg, opacity: pressed ? 0.85 : 1 })}>
                        <Text variant="largeTitle" style={{ fontSize: 38, lineHeight: 44 }}>{look.glyph}</Text>
                        <View>
                          <Text variant="headline" style={{ color: look.ink }} lines={1}>{games[id].title}</Text>
                          <Text variant="footnote" style={{ color: look.ink }}>{'⭐'.repeat(card?.best ?? 0)}{'☆'.repeat(3 - (card?.best ?? 0))}</Text>
                        </View>
                      </Pressable>
                    )
                  })}
                </View>
              </>
            )}
          </View>
        ) : null}

        {view.name === 'words' ? <WordExplorer /> : null}
        {view.name === 'loading' ? <Loading label="Getting ready" /> : null}
        {view.name === 'play' && view.plan.game === 'memory' ? <MemoryGame key={view.key} initial={view.plan.state} onFinish={(moves) => void finish(view.plan, moves)} /> : null}
        {view.name === 'play' && view.plan.game !== 'memory' ? <QuestionGame key={view.key} questions={view.plan.questions} onFinish={(m, o) => void finish(view.plan, m, o)} /> : null}

        {view.name === 'done' ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[4] }}>
            <Text variant="largeTitle" align="center" accessibilityRole="header">Well done, {name}! 🎉</Text>
            <View style={{ flexDirection: 'row', gap: space[2] }} accessible accessibilityLabel={`${view.result.stars} out of 3 stars`}>
              {[1, 2, 3].map((n) => <Text key={n} variant="largeTitle" style={{ fontSize: 64, lineHeight: 76, opacity: n <= view.result.stars ? 1 : 0.2 }}>⭐</Text>)}
            </View>
            {view.result.goalReached ? <Text variant="title3" align="center" color="leaf">🎯 You reached today's goal!</Text> : <Text variant="subhead" color="muted">Today: {Math.min(view.result.todayStars, view.result.goal)} of {view.result.goal} ⭐</Text>}
            {view.result.streak > 1 ? <Text variant="title3" align="center">🔥 {view.result.streak} days in a row</Text> : null}
            {view.result.unlockedNext ? <Text variant="title3" align="center" color="leaf">A new level is open! 🔓</Text> : null}
            <View style={{ width: '100%', gap: space[3] }}>
              <Button label="Play again" icon="refresh-cw" onPress={() => void begin(view.plan.game)} />
              <Button label="Pick another game" variant="tonal" onPress={() => setView({ name: 'menu' })} />
            </View>
          </View>
        ) : null}
      </View>

      {gate?.why === 'leave' ? <GateSheet title="Leave Kid Mode?" onPass={() => { setGate(null); say.stop(); navigation.goBack() }} onCancel={() => setGate(null)} /> : null}
      {gate?.why === 'more' ? <GateSheet title="Keep playing?" onPass={() => { setGate(null); started.current = Date.now(); setOnBreak(false) }} onCancel={() => setGate(null)} /> : null}

      {onBreak && !gate ? (
        <View accessibilityViewIsModal style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: space[6], gap: space[5], zIndex: 5 }}>
          <Text variant="largeTitle" style={{ fontSize: 80, lineHeight: 92 }}>🌳</Text>
          <Text variant="largeTitle" align="center" accessibilityRole="header">Time for a break!</Text>
          <Text variant="title3" align="center" color="muted">Great playing, {name}. Rest your eyes and go and play outside.</Text>
          <View style={{ width: '100%', gap: space[3] }}>
            <Button label="Grown-up: keep playing" variant="tonal" onPress={() => setGate({ why: 'more' })} />
            <Button label="All done" onPress={() => setGate({ why: 'leave' })} />
          </View>
        </View>
      ) : null}
    </View>
  )
}
