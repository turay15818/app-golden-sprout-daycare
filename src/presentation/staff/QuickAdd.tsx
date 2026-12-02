import React, { useState } from 'react'
import { Pressable, View } from 'react-native'
import { amountText, entryKinds, mins, needsText, presets, type EntryKind } from '../../domain/school/School'
import { useTheme } from '../design/theme'
import { space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Field } from '../ui/Field'
import { Icon, type IconName } from '../ui/Icon'
import { Text } from '../ui/Text'
import { said } from './said'

const Pick = ({ label, on, onPress, icon }: { label: string; on: boolean; onPress: () => void; icon?: IconName }) => {
  const { c } = useTheme()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space[1], minHeight: 44, paddingHorizontal: space[4], borderRadius: 22, backgroundColor: on ? c.brand : c.surface2 }}>
      {icon ? <Icon name={icon} size={18} color={on ? 'onBrand' : 'muted'} /> : null}
      <Text variant="subhead" weight="600" style={{ color: on ? c.onBrand : c.ink }}>{label}</Text>
    </Pressable>
  )
}

/** Pick what happened, tap a preset, add it to one child or to everyone selected. */
export function QuickAdd({ ids, label, onDone, onMessage }: { ids: ReadonlyArray<string>; label: string; onDone: () => void; onMessage: (m: string, bad?: boolean) => void }) {
  const { container } = useApp()
  const [kind, setKind] = useState<EntryKind | null>(null)
  const [detail, setDetail] = useState('')
  const [amount, setAmount] = useState(3)
  const [busy, setBusy] = useState(false)
  const open = (k: EntryKind) => { setKind(k === kind ? null : k); setDetail(''); setAmount(k === 'nap' ? 60 : 3) }
  const ready = !!kind && ids.length > 0 && (!needsText(kind) || detail.trim().length > 0)

  const add = async () => {
    if (!kind || !ready || busy) return
    setBusy(true)
    try {
      const r = await container.school.addEntries({ childIds: ids, kind, detail: detail.trim(), amount: kind === 'meal' || kind === 'drink' || kind === 'nap' ? amount : null })
      onMessage(r.skipped ? `Added to ${r.added}. ${r.skipped} skipped (not signed in).` : `Added to ${r.added}`)
      setKind(null); onDone()
    } catch (e) { onMessage(said(e), true) } finally { setBusy(false) }
  }

  return (
    <Card style={{ gap: space[3] }}>
      <Text variant="headline">{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        {entryKinds.map((k) => <Pick key={k.kind} label={k.label} icon={k.icon as IconName} on={kind === k.kind} onPress={() => open(k.kind)} />)}
      </View>
      {kind && presets[kind] ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          {presets[kind]!.map((p) => <Pick key={p} label={p} on={detail === p} onPress={() => setDetail(detail === p ? '' : p)} />)}
        </View>
      ) : null}
      {kind === 'meal' || kind === 'drink' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          {[0, 1, 2, 3].map((n) => <Pick key={n} label={amountText({ id: '', kind, at: '', detail: '', amount: n })} on={amount === n} onPress={() => setAmount(n)} />)}
        </View>
      ) : null}
      {kind === 'nap' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
          <Pick label="− 15" on={false} onPress={() => setAmount((a) => Math.max(15, a - 15))} />
          <Text variant="title3">{mins(amount)}</Text>
          <Pick label="+ 15" on={false} onPress={() => setAmount((a) => Math.min(240, a + 15))} />
        </View>
      ) : null}
      {kind && needsText(kind) ? <Field label={kind === 'medicine' ? 'Medicine and dose' : 'Note'} value={detail} onChangeText={setDetail} placeholder={kind === 'medicine' ? 'Medicine and dose given' : 'Write a note for the parent'} maxLength={200} /> : null}
      {kind ? <Button label={ids.length > 1 ? `Add to ${ids.length} children` : 'Add'} icon="plus" loading={busy} disabled={!ready} onPress={() => void add()} /> : null}
    </Card>
  )
}
