import React, { useEffect, useRef, useState } from 'react'
import { Pressable, View, useWindowDimensions } from 'react-native'
import { words, flipCard, isFaceUp, memoryDone, needsSettle, settle, type MemoryState } from '../../domain/learning/Learning'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { Text } from '../ui/Text'

export function MemoryGame({ initial, onFinish }: { initial: MemoryState; onFinish: (moves: number) => void }) {
  const { c } = useTheme()
  const { container } = useApp()
  const say = container.narrator
  const { width } = useWindowDimensions()
  const [s, setS] = useState(initial)
  const done = useRef(false)
  const announced = useRef(0)
  const cols = initial.cards.length <= 4 ? 2 : initial.cards.length <= 6 ? 3 : 4
  const gap = space[3]
  const size = Math.min(cols === 2 ? 150 : cols === 3 ? 120 : 96, Math.floor((Math.min(width, 440) - space[4] * 2 - gap * (cols - 1)) / cols))

  useEffect(() => {
    if (needsSettle(s)) { const t = setTimeout(() => setS((cur) => settle(cur)), 900); return () => clearTimeout(t) }
    if (s.matched.length > announced.current) { announced.current = s.matched.length; if (!memoryDone(s)) say.sayNext('A match!') }
    if (memoryDone(s) && !done.current) { done.current = true; const t = setTimeout(() => onFinish(s.moves), 900); return () => clearTimeout(t) }
    return undefined
  }, [s, onFinish, say])

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[5] }}>
      <Text variant="title1" align="center" accessibilityRole="header">Find the twins</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap, maxWidth: cols * (size + gap) }}>
        {s.cards.map((card) => {
          const up = isFaceUp(s, card.id)
          const matched = s.matched.includes(card.pairId)
          return (
            <Pressable key={card.id} accessibilityRole="button" accessibilityLabel={up ? `${card.glyph}` : 'Face down card'} disabled={up || needsSettle(s)} onPress={() => { const name = words.find((x) => x.glyph === card.glyph)?.text ?? (card.glyph === '☀️' ? 'Sun' : ''); if (name) say.say(name); setS((cur) => flipCard(cur, card.id)) }}
              style={{ width: size, height: size * 1.1, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: matched ? c.leafSoft : up ? c.surface : c.brand, borderWidth: 3, borderColor: matched ? c.leaf : up ? c.line : c.brand }}>
              {up ? <Text variant="largeTitle" style={{ fontSize: size * 0.5, lineHeight: size * 0.6 }}>{card.glyph}</Text> : <Text variant="largeTitle" style={{ color: c.onBrand }}>?</Text>}
            </Pressable>
          )
        })}
      </View>
      <Text variant="subhead" color="muted">{s.matched.length} of {s.cards.length / 2} pairs found</Text>
    </View>
  )
}
