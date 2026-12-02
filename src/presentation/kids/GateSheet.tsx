import React, { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { Icon } from '../ui/Icon'
import { Text } from '../ui/Text'

// A sum only an adult will find easy. Used before leaving Kid Mode or adding time.
export function GateSheet({ title, onPass, onCancel }: { title: string; onPass: () => void; onCancel: () => void }) {
  const { c } = useTheme()
  const { container } = useApp()
  const [gate, setGate] = useState(() => container.newGate.execute())
  const [wrong, setWrong] = useState(false)
  return (
    <View accessibilityViewIsModal style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.overlay, alignItems: 'center', justifyContent: 'center', padding: space[6], zIndex: 10 }}>
      <View style={{ width: '100%', maxWidth: 380, backgroundColor: c.surface, borderRadius: radius.lg, padding: space[6], gap: space[4], alignItems: 'center' }}>
        <Icon name="lock" size={28} color="brand" />
        <Text variant="title2" align="center">{title}</Text>
        <Text variant="subhead" color="muted" align="center">Grown-ups only. What is</Text>
        <Text variant="largeTitle" accessibilityRole="header">{gate.question}?</Text>
        <View style={{ flexDirection: 'row', gap: space[3] }}>
          {gate.options.map((o) => (
            <Pressable key={o} accessibilityRole="button" accessibilityLabel={String(o)} onPress={() => { if (o === gate.answer) onPass(); else { setWrong(true); setGate(container.newGate.execute()) } }}
              style={({ pressed }) => ({ minWidth: 76, height: 64, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.brandTint : c.surface2, borderWidth: 1, borderColor: c.line })}>
              <Text variant="title2">{o}</Text>
            </Pressable>
          ))}
        </View>
        {wrong ? <Text variant="footnote" color="berry">Not quite. Here is a new one.</Text> : null}
        <Pressable accessibilityRole="button" onPress={onCancel} hitSlop={10} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text variant="subhead" color="brand" weight="600">Stay here</Text>
        </Pressable>
      </View>
    </View>
  )
}
