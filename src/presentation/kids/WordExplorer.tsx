import React, { useEffect, useState } from 'react'
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native'
import type { WordCard, WordGroup } from '../../application/learningUseCases'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Icon } from '../ui/Icon'
import { Loading } from '../ui/States'
import { Text } from '../ui/Text'

const dot = { new: '#9CA3AF', learning: '#F5C518', known: '#2F9E5B' } as const

// "Name it": touch any picture and the phone says its name. Children hear the word while they see it and see it written.
export function WordExplorer() {
  const { c } = useTheme()
  const { container, child } = useApp()
  const { width } = useWindowDimensions()
  const lib = useAsync(() => (child ? container.getWordLibrary.execute(child) : Promise.resolve([])), [container, child?.id])
  const [group, setGroup] = useState<WordGroup | null>(null)
  const [chosen, setChosen] = useState<WordCard | null>(null)
  const say = container.narrator
  useEffect(() => () => say.stop(), [say])

  const groups = lib.data ?? []
  if (lib.loading && groups.length === 0) return <Loading />

  if (!group) {
    return (
      <ScrollView contentContainerStyle={{ gap: space[4], paddingVertical: space[4] }} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 4 }}>
          <Text variant="largeTitle" accessibilityRole="header">Name it! 🗣️</Text>
          <Text variant="title3" color="muted">Touch a picture to hear its name.</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
          {groups.map((g) => (
            <Pressable key={g.id} accessibilityRole="button" accessibilityLabel={`${g.title}, ${g.known} of ${g.words.length} words known`}
              onPress={() => { setGroup(g); setChosen(null); say.say(g.title) }} style={({ pressed }) => ({ width: '48%', flexGrow: 1, minHeight: 124, borderRadius: radius.lg, padding: space[4], justifyContent: 'space-between', backgroundColor: g.bg, opacity: pressed ? 0.85 : 1 })}>
              <Text variant="largeTitle" style={{ fontSize: 44, lineHeight: 52 }}>{g.glyph}</Text>
              <View>
                <Text variant="title3" style={{ color: g.ink }}>{g.title}</Text>
                <Text variant="footnote" style={{ color: g.ink }}>{g.known} of {g.words.length} known</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    )
  }

  const cols = 3
  const size = Math.min(120, Math.floor((Math.min(width, 440) - space[4] * 2 - space[3] * (cols - 1)) / cols))
  const speak = (w: WordCard, slow = false) => { setChosen(w); say.say(w.text, { slow }) }
  return (
    <ScrollView contentContainerStyle={{ gap: space[4], paddingVertical: space[4] }} showsVerticalScrollIndicator={false}>
      <Pressable accessibilityRole="button" accessibilityLabel="All groups" onPress={() => { setGroup(null); setChosen(null); say.stop() }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 }}>
        <Icon name="chevron-left" size={22} color="brand" /><Text variant="subhead" color="brand" weight="700">All groups</Text>
      </Pressable>
      <View style={{ minHeight: 190, borderRadius: radius.lg, backgroundColor: group.bg, alignItems: 'center', justifyContent: 'center', gap: space[2], padding: space[4] }} accessible accessibilityLabel={chosen ? chosen.text : group.title}>
        {chosen ? (
          <>
            <Text variant="largeTitle" style={{ fontSize: 80, lineHeight: 92 }}>{chosen.glyph}</Text>
            <Text variant="largeTitle" style={{ color: group.ink }}>{chosen.text}</Text>
            <View style={{ flexDirection: 'row', gap: space[3] }}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Say ${chosen.text} again`} onPress={() => speak(chosen)} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 44, paddingHorizontal: space[4], borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.7)' }}>
                <Icon name="volume-2" size={20} color="#17131D" /><Text variant="subhead" weight="700" style={{ color: '#17131D' }}>Again</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Say ${chosen.text} slowly`} onPress={() => speak(chosen, true)} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 44, paddingHorizontal: space[4], borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.7)' }}>
                <Text variant="subhead">🐢</Text><Text variant="subhead" weight="700" style={{ color: '#17131D' }}>Slowly</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <Text variant="largeTitle" style={{ fontSize: 64, lineHeight: 74 }}>{group.glyph}</Text>
            <Text variant="title1" style={{ color: group.ink }}>{group.title}</Text>
            <Text variant="subhead" style={{ color: group.ink }}>Touch a picture</Text>
          </>
        )}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3], justifyContent: 'center' }}>
        {group.words.map((w) => (
          <Pressable key={w.id} accessibilityRole="button" accessibilityLabel={w.text} onPress={() => speak(w)}
            style={({ pressed }) => ({ width: size, height: size * 1.05, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.brandTint : c.surface, borderWidth: 3, borderColor: chosen?.id === w.id ? c.brand : c.line })}>
            <Text variant="largeTitle" style={{ fontSize: size * 0.42, lineHeight: size * 0.5 }}>{w.glyph}</Text>
            <Text variant="footnote" weight="700" lines={1}>{w.text}</Text>
            <View accessibilityElementsHidden style={{ position: 'absolute', top: 8, right: 8, width: 10, height: 10, borderRadius: 5, backgroundColor: dot[w.state] }} />
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: space[4], justifyContent: 'center' }}>
        {(['known', 'learning', 'new'] as const).map((k) => (
          <View key={k} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: dot[k] }} /><Text variant="caption" color="muted">{k === 'new' ? 'new' : k === 'learning' ? 'learning' : 'I know it'}</Text></View>
        ))}
      </View>
    </ScrollView>
  )
}
