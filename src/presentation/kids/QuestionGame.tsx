import React, { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, View, useWindowDimensions } from 'react-native'
import type { Option, Question, WordOutcome } from '../../domain/learning/Learning'
import { countAloud, tryAgain } from '../../domain/learning/Speech'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { Icon } from '../ui/Icon'
import { Text } from '../ui/Text'
import { ShapeGlyph } from './ShapeGlyph'

type Mark = 'right' | 'wrong' | null

function Prompt({ q, onTap }: { q: Question; onTap: () => void }) {
  const { c } = useTheme()
  const v = q.visual
  if (v.kind === 'items') {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${v.count} ${v.glyph}. Touch to count aloud`} onPress={onTap} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, maxWidth: 340 }}>
        {Array.from({ length: v.count }, (_, i) => <Text key={i} variant="largeTitle" style={{ fontSize: v.count > 6 ? 52 : v.count > 3 ? 72 : 100, lineHeight: v.count > 6 ? 62 : v.count > 3 ? 84 : 116 }}>{v.glyph}</Text>)}
      </Pressable>
    )
  }
  if (v.kind === 'colour') return <View accessibilityLabel="Colour to match" accessible style={{ width: 210, height: 210, borderRadius: radius.lg, backgroundColor: v.hex }} />
  if (v.kind === 'shape') return <ShapeGlyph shape={v.shape} hex={v.hex} size={210} />
  if (v.kind === 'letter') {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`The letter ${v.letter}. Touch to hear it`} onPress={onTap} style={{ width: 210, height: 210, borderRadius: 105, backgroundColor: c.brandTint, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="largeTitle" style={{ fontSize: 140, lineHeight: 160, color: c.brand }}>{v.letter}</Text>
      </Pressable>
    )
  }
  if (v.kind === 'listen') {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel="Hear the word again" onPress={onTap} style={({ pressed }) => ({ width: 190, height: 190, borderRadius: 95, backgroundColor: pressed ? c.brand : c.brandTint, alignItems: 'center', justifyContent: 'center', gap: 6 })}>
        <Icon name="volume-2" size={84} color="brand" stroke={1.6} />
        <Text variant="subhead" color="brand" weight="700">Tap to hear</Text>
      </Pressable>
    )
  }
  return null
}

function OptionTile({ o, mark, disabled, onPress, w, h }: { o: Option; mark: Mark; disabled: boolean; onPress: () => void; w: number; h: number }) {
  const { c } = useTheme()
  const pop = useRef(new Animated.Value(1)).current
  const shake = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (mark === 'right') Animated.sequence([Animated.spring(pop, { toValue: 1.12, useNativeDriver: true, speed: 30 }), Animated.spring(pop, { toValue: 1, useNativeDriver: true })]).start()
    if (mark === 'wrong') Animated.sequence([6, -6, 4, -4, 0].map((x) => Animated.timing(shake, { toValue: x, duration: 55, useNativeDriver: true }))).start()
  }, [mark, pop, shake])
  const bg = mark === 'right' ? c.leafSoft : mark === 'wrong' ? c.surface2 : c.surface
  const bare = o.glyph && !o.hex && !o.shape && !o.label
  return (
    <Animated.View style={{ transform: [{ scale: pop }, { translateX: shake }], opacity: mark === 'wrong' ? 0.45 : 1 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={o.label} disabled={disabled} onPress={onPress}
        style={({ pressed }) => ({ width: w, minHeight: h, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', gap: space[1], backgroundColor: pressed ? c.brandTint : bg, borderWidth: 3, borderColor: mark === 'right' ? c.leaf : c.line, padding: space[2] })}>
        {o.hex && !o.shape ? <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: o.hex }} /> : null}
        {o.shape ? <ShapeGlyph shape={o.shape} hex={o.hex ?? c.brand} size={84} /> : null}
        {o.glyph ? <Text variant="largeTitle" style={{ fontSize: bare ? 64 : 52, lineHeight: bare ? 72 : 60 }}>{o.glyph}</Text> : null}
        {!o.hex && !o.shape ? <Text variant={o.glyph ? 'headline' : 'largeTitle'} style={o.glyph ? undefined : { fontSize: 52, lineHeight: 60 }}>{o.label}</Text> : null}
        {mark === 'right' ? <View style={{ position: 'absolute', top: 6, right: 6 }}><Icon name="circle-check" size={26} color="leaf" /></View> : null}
      </Pressable>
    </Animated.View>
  )
}

export function QuestionGame({ questions, onFinish }: { questions: ReadonlyArray<Question>; onFinish: (mistakes: number, outcomes: ReadonlyArray<WordOutcome>) => void }) {
  const { c } = useTheme()
  const { container } = useApp()
  const say = container.narrator
  const [i, setI] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [missedHere, setMissedHere] = useState(false)
  const [marks, setMarks] = useState<Record<number, Mark>>({})
  const [help, setHelp] = useState(false)
  const outcomes = useRef<WordOutcome[]>([])
  const lock = useRef(false)
  const q = questions[i]

  useEffect(() => {
    setMarks({}); setHelp(false); setMissedHere(false); lock.current = false
    const first = questions[i]
    const t = setTimeout(() => { if (first) say.say(first.say) }, i === 0 ? 450 : 250)
    return () => clearTimeout(t)
  }, [i, questions, say])
  useEffect(() => () => say.stop(), [say])

  if (!q) return null
  const pick = (idx: number) => {
    if (lock.current) return
    const o = q.options[idx] as Option
    if (idx === q.answer) {
      lock.current = true
      setMarks({ [idx]: 'right' })
      say.say(`Yes! ${q.reveal}`)
      if (q.wordId) outcomes.current.push({ wordId: q.wordId, firstTry: !missedHere })
      const m = mistakes
      setTimeout(() => { if (i + 1 >= questions.length) onFinish(m, outcomes.current); else setI(i + 1) }, 1500)
    } else {
      setMistakes((n) => n + 1); setMissedHere(true); setMarks((cur) => ({ ...cur, [idx]: 'wrong' }))
      // Name what they touched, then invite another go: the child hears the word for what they picked.
      say.say(q.visual.kind === 'listen' ? `That is the ${(o.say ?? o.label).toLowerCase()}.` : (o.say ?? o.label))
      say.sayNext(tryAgain(Math.random))
    }
  }
  const tapPrompt = () => {
    if (q.visual.kind === 'items') say.say(countAloud(q.visual.count), { slow: true })
    else if (q.visual.kind === 'letter') say.say(`${q.visual.letter}. ${q.reveal}`, { slow: true })
    else say.say(q.say)
  }
  const { width, height } = useWindowDimensions()
  const per = Math.min(q.options.length, 3)
  const tileW = Math.min(q.options.length <= 2 ? 160 : 112, Math.floor((Math.min(width, 440) - space[4] * 2 - space[3] * (per - 1)) / per))
  const tileH = height < 700 ? 112 : 136
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'space-between', paddingVertical: space[4], gap: space[4] }}>
      <View style={{ flexDirection: 'row', gap: 8 }} accessibilityLabel={`Question ${i + 1} of ${questions.length}`} accessible>
        {questions.map((_, k) => <View key={k} style={{ width: k === i ? 28 : 10, height: 10, borderRadius: 5, backgroundColor: k <= i ? c.brand : c.surface3 }} />)}
      </View>
      <Text variant="title1" align="center" accessibilityRole="header">{q.prompt}</Text>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: height < 700 ? 150 : 220 }}><Prompt q={q} onTap={tapPrompt} /></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space[3] }}>
        {q.options.map((o, idx) => <OptionTile key={`${i}-${idx}`} o={o} w={tileW} h={tileH} mark={marks[idx] ?? null} disabled={marks[idx] === 'wrong' || marks[idx] === 'right'} onPress={() => pick(idx)} />)}
      </View>
      <View style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: space[4] }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Hear the question again" onPress={() => say.say(q.say)} hitSlop={8}
          style={{ flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 48, paddingHorizontal: space[4], borderRadius: radius.pill, backgroundColor: c.brandTint }}>
          <Icon name="volume-2" size={20} color="brand" /><Text variant="subhead" color="brand" weight="700">Hear again</Text>
        </Pressable>
        {help ? <Text variant="footnote" color="muted" style={{ flex: 1 }}>{q.hint}</Text> : (
          <Pressable accessibilityRole="button" onPress={() => setHelp(true)} hitSlop={8} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 48 }}>
            <Icon name="info" size={18} color="muted" /><Text variant="footnote" color="muted">Grown-up help</Text>
          </Pressable>
        )}
      </View>
    </View>
  )
}
