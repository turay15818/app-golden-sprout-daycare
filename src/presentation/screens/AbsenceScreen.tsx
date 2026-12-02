import React, { useState } from 'react'
import { Pressable, TextInput, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { AbsenceReason } from '../../domain/dailySheet/AbsenceNotice'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { longDate } from '../format/format'
import { useApp } from '../state/AppState'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { Screen } from '../ui/Screen'
import { Text } from '../ui/Text'

const reasons: ReadonlyArray<{ id: AbsenceReason; label: string }> = [
  { id: 'illness', label: 'Not well' }, { id: 'family', label: 'Family' }, { id: 'travel', label: 'Travel' }, { id: 'religious', label: 'Religious' }, { id: 'other', label: 'Other' },
]
const DAY = 86_400_000

export function AbsenceScreen() {
  const { c } = useTheme()
  const navigation = useNavigation()
  const { container, child } = useApp()
  const today = new Date(container.clock.now().toDateString())
  const [days, setDays] = useState(1)
  const [reason, setReason] = useState<AbsenceReason>('illness')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const to = new Date(today.getTime() + (days - 1) * DAY)

  const submit = async () => {
    if (!child) return
    setBusy(true); setError(null)
    const r = await container.submitAbsence.execute({ childId: child.id, from: today, to, reason, note: note.trim() || undefined })
    setBusy(false)
    if (r.ok) setSent(true); else setError(r.error.message)
  }

  if (sent) {
    return (
      <Screen onBack={() => navigation.goBack()} closeInstead title="Absence">
        <View style={{ alignItems: 'center', gap: space[3], paddingTop: space[6] }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.leafSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={36} color="leaf" /></View>
          <Text variant="title2" align="center">The room has been told</Text>
          <Text variant="body" color="muted" align="center">{child?.firstName} is marked away until {longDate(to)}. If plans change, message the room.</Text>
        </View>
        <Button label="Done" onPress={() => navigation.goBack()} />
      </Screen>
    )
  }

  return (
    <Screen onBack={() => navigation.goBack()} closeInstead title="Report an absence">
      <Text variant="body" color="muted">Let the {child?.room.name} team know so they can plan meals and staffing.</Text>
      <Text variant="title3" accessibilityRole="header">How long?</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.surface, borderRadius: radius.md, borderWidth: 1, borderColor: c.line, padding: space[2] }}>
        <Stepper icon="minus" label="Fewer days" disabled={days <= 1} onPress={() => setDays((d) => Math.max(1, d - 1))} />
        <View style={{ alignItems: 'center' }}>
          <Text variant="title3">{days === 1 ? 'Today only' : `${days} days`}</Text>
          <Text variant="footnote" color="muted">Back on {longDate(new Date(to.getTime() + DAY))}</Text>
        </View>
        <Stepper icon="plus" label="More days" disabled={days >= 14} onPress={() => setDays((d) => Math.min(14, d + 1))} />
      </View>
      <Text variant="title3" accessibilityRole="header">Reason</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        {reasons.map((r) => {
          const on = r.id === reason
          return (
            <Pressable key={r.id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setReason(r.id)}
              style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: space[4], borderRadius: radius.pill, backgroundColor: on ? c.brand : c.surface, borderWidth: 1, borderColor: on ? c.brand : c.line }}>
              <Text variant="subhead" weight="600" style={{ color: on ? c.onBrand : c.ink }}>{r.label}</Text>
            </Pressable>
          )
        })}
      </View>
      <TextInput value={note} onChangeText={setNote} placeholder="Anything the team should know? (optional)" placeholderTextColor={c.faint} multiline accessibilityLabel="Note for the room"
        style={{ minHeight: 96, textAlignVertical: 'top', padding: space[4], borderRadius: radius.md, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, color: c.ink, fontSize: 17 }} />
      {error ? <Text variant="footnote" color="berry">{error}</Text> : null}
      <Button label="Send to the room" loading={busy} onPress={submit} />
      <Button label="Cancel" variant="plain" onPress={() => navigation.goBack()} />
    </Screen>
  )
}

function Stepper({ icon, label, disabled, onPress }: { icon: 'plus' | 'minus'; label: string; disabled: boolean; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.brandTint, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}>
      <Icon name={icon} size={24} color="brand" />
    </Pressable>
  )
}
