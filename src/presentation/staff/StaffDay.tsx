import React, { useCallback, useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { moods, progress, type SheetKid } from '../../domain/school/School'
import { useTheme } from '../design/theme'
import { space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Icon } from '../ui/Icon'
import { Screen } from '../ui/Screen'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'
import { QuickAdd } from './QuickAdd'
import { said } from './said'

const initialsOf = (k: SheetKid) => `${k.firstName[0] ?? ''}${k.lastName[0] ?? ''}`.toUpperCase()

/** The daily sheet, for the whole room at once: select children, add what happened, send each family their day. */
export function StaffDay() {
  const { container } = useApp()
  const { c } = useTheme()
  const navigation = useNavigation()
  const d = useAsync(() => container.school.sheets(), [container])
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null)
  const [sending, setSending] = useState(false)
  useFocusEffect(useCallback(() => { d.refresh() }, [d.refresh])) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (note && !note.bad) { const t = setTimeout(() => setNote(null), 3500); return () => clearTimeout(t) } }, [note])

  const kids = d.data?.children ?? []
  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n })
  const ids = [...picked].filter((id) => kids.some((k) => k.id === id))
  const unsent = kids.filter((k) => !k.sheet.sentAt && progress(k.sheet) > 0)

  const sendAll = async () => {
    if (sending || !unsent.length) return
    setSending(true)
    try { const r = await container.school.sendSheets(unsent.map((k) => k.id)); setNote({ text: `Sent to ${r.sent} ${r.sent === 1 ? 'family' : 'families'}` }); d.refresh() } catch (e) { setNote({ text: said(e), bad: true }) } finally { setSending(false) }
  }

  return (
    <Screen tab title="Day" eyebrow={kids.length ? `${kids.length} here today` : 'Daily sheets'} refreshing={d.refreshing} onRefresh={d.refresh} gap={space[4]}>
      {d.loading && !d.data ? <Loading /> : d.error && !d.data ? <ErrorState message={d.error} onRetry={d.reload} /> : kids.length === 0 ? (
        <Empty icon="file-text" title="No one signed in yet" body="Children appear here once they are signed in on the Room tab." />
      ) : (
        <>
          {note ? <Card tone={note.bad ? 'berrySoft' : 'leafSoft'}><Text variant="subhead" color={note.bad ? 'berry' : 'leaf'}>{note.text}</Text></Card> : null}
          <QuickAdd ids={ids} label={ids.length ? `Add for ${ids.length} selected` : 'Select children, then add'} onDone={() => { setPicked(new Set()); d.refresh() }} onMessage={(text, bad) => setNote({ text, bad })} />
          <View style={{ flexDirection: 'row', gap: space[2] }}>
            <View style={{ flex: 1 }}><Button label={ids.length === kids.length ? 'Clear selection' : 'Select everyone'} variant="plain" onPress={() => setPicked(ids.length === kids.length ? new Set() : new Set(kids.map((k) => k.id)))} /></View>
            <View style={{ flex: 1 }}><Button label={unsent.length ? `Send ${unsent.length} to parents` : 'All sent'} icon="send" variant="tonal" loading={sending} disabled={!unsent.length} onPress={() => void sendAll()} /></View>
          </View>
          {kids.map((k) => {
            const on = picked.has(k.id), p = progress(k.sheet)
            return (
              <Card key={k.id} style={{ borderColor: on ? c.brand : c.line, borderWidth: on ? 2 : 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`Select ${k.firstName}`} onPress={() => toggle(k.id)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 56 }}>
                    <Avatar label={on ? '✓' : initialsOf(k)} size={48} tone={on ? 'leafSoft' : 'brandTint'} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text variant="headline" lines={1}>{k.name}</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[1] }}>
                        <Chip label={`${k.sheet.entries.length} ${k.sheet.entries.length === 1 ? 'entry' : 'entries'}`} />
                        {k.sheet.mood ? <Chip label={moods.find((m) => m.value === k.sheet.mood)!.label} tone="sun" /> : null}
                        {k.sheet.sentAt ? <Chip label="Sent" tone="leaf" icon="check" /> : p === 0 ? <Chip label="Empty" tone="berry" /> : null}
                      </View>
                    </View>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Open ${k.firstName}'s sheet`} onPress={() => navigation.navigate('StaffSheet', { childId: k.id })} hitSlop={8} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="chevron-right" color="muted" />
                  </Pressable>
                </View>
              </Card>
            )
          })}
        </>
      )}
    </Screen>
  )
}
