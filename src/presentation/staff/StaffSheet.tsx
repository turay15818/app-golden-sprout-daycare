import React, { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { amountText, moods, type IncidentKind, type Mood } from '../../domain/school/School'
import { space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Field } from '../ui/Field'
import { Screen, Section } from '../ui/Screen'
import { Segmented } from '../ui/Segmented'
import { ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'
import { QuickAdd } from './QuickAdd'
import { said } from './said'

const incidentKinds: ReadonlyArray<{ value: IncidentKind; label: string }> = [{ value: 'bump', label: 'Bump' }, { value: 'fall', label: 'Fall' }, { value: 'bite', label: 'Bite' }, { value: 'illness', label: 'Unwell' }, { value: 'other', label: 'Other' }]

/** One child's day: mood, a note for the parent, everything that happened, and the incident form. */
export function StaffSheet({ route }: { route: { params: { childId: string } } }) {
  const { container } = useApp()
  const navigation = useNavigation()
  const d = useAsync(() => container.school.sheets(), [container])
  const kid = d.data?.children.find((k) => k.id === route.params.childId)
  const [mood, setMood] = useState<Mood | null>(null)
  const [text, setText] = useState('')
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [incident, setIncident] = useState(false)
  useEffect(() => { if (kid && !loaded) { setMood(kid.sheet.mood); setText(kid.sheet.note ?? ''); setLoaded(true) } }, [kid, loaded])

  const save = async () => { try { await container.school.saveSheet(route.params.childId, { mood, note: text.trim() || null }); setMsg({ text: 'Saved' }); d.refresh() } catch (e) { setMsg({ text: said(e), bad: true }) } }
  const remove = async (id: string) => { try { await container.school.removeEntry(id); d.refresh() } catch (e) { setMsg({ text: said(e), bad: true }) } }
  const send = async () => { try { const r = await container.school.sendSheets([route.params.childId]); setMsg({ text: r.sent ? 'Sent to the family' : 'Nothing to send yet' }); d.refresh() } catch (e) { setMsg({ text: said(e), bad: true }) } }

  return (
    <Screen onBack={() => navigation.goBack()} title={kid?.firstName ?? 'Daily sheet'} gap={space[4]}>
      {d.loading && !d.data ? <Loading /> : d.error && !d.data ? <ErrorState message={d.error} onRetry={d.reload} /> : !kid ? <Text variant="subhead" color="muted">This child is not signed in today.</Text> : (
        <>
          {msg ? <Card tone={msg.bad ? 'berrySoft' : 'leafSoft'}><Text variant="subhead" color={msg.bad ? 'berry' : 'leaf'}>{msg.text}</Text></Card> : null}
          <Section title="Mood">
            <Segmented options={moods.map((m) => ({ value: m.value, label: m.label }))} value={mood ?? ('' as Mood)} onChange={setMood} />
          </Section>
          <Section title="A note for the parent">
            <Field label="Note for the parent" value={text} onChangeText={setText} placeholder="How was their day?" multiline maxLength={600} />
            <Button label="Save mood and note" variant="tonal" onPress={() => void save()} />
          </Section>
          <QuickAdd ids={[kid.id]} label="Add to the day" onDone={d.refresh} onMessage={(t, bad) => setMsg({ text: t, bad })} />
          <Section title={`Today so far (${kid.sheet.entries.length})`}>
            {kid.sheet.entries.length === 0 ? <Text variant="subhead" color="muted">Nothing yet.</Text> : kid.sheet.entries.map((e) => (
              <Card key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                <Text variant="footnote" color="muted" style={{ width: 44 }}>{e.at.slice(0, 5)}</Text>
                <View style={{ flex: 1 }}>
                  <Text variant="subhead" weight="600" style={{ textTransform: 'capitalize' }}>{e.kind}{e.detail ? ` · ${e.detail}` : ''}</Text>
                  {amountText(e) ? <Text variant="footnote" color="muted">{amountText(e)}</Text> : null}
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${e.kind} entry`} onPress={() => void remove(e.id)} hitSlop={8}><Text variant="footnote" color="berry">Remove</Text></Pressable>
              </Card>
            ))}
          </Section>
          <Button label={kid.sheet.sentAt ? 'Send again' : 'Send to the family'} icon="send" onPress={() => void send()} />
          <Button label={incident ? 'Close incident form' : 'Report an incident'} variant="plain" icon="triangle-alert" onPress={() => setIncident((v) => !v)} />
          {incident ? <IncidentForm childId={kid.id} onDone={(t, bad) => { setMsg({ text: t, bad }); if (!bad) setIncident(false) }} /> : null}
        </>
      )}
    </Screen>
  )
}

function IncidentForm({ childId, onDone }: { childId: string; onDone: (m: string, bad?: boolean) => void }) {
  const { container } = useApp()
  const [kind, setKind] = useState<IncidentKind>('bump')
  const [what, setWhat] = useState('')
  const [action, setAction] = useState('')
  const [told, setTold] = useState(true)
  const [busy, setBusy] = useState(false)
  const ok = what.trim().length >= 3 && action.trim().length >= 3
  const go = async () => {
    if (!ok || busy) return
    setBusy(true)
    try { await container.school.reportIncident({ childId, kind, what: what.trim(), actionTaken: action.trim(), parentTold: told }); onDone('Incident recorded') } catch (e) { onDone(said(e), true) } finally { setBusy(false) }
  }
  return (
    <Card style={{ gap: space[3] }}>
      <Segmented options={incidentKinds} value={kind} onChange={setKind} />
      <Field label="What happened" value={what} onChangeText={setWhat} placeholder="What happened?" multiline maxLength={2000} />
      <Field label="What you did" value={action} onChangeText={setAction} placeholder="What did you do?" multiline maxLength={2000} />
      <Segmented options={[{ value: 'yes', label: 'Parent told' }, { value: 'no', label: 'Not yet' }]} value={told ? 'yes' : 'no'} onChange={(v) => setTold(v === 'yes')} />
      <Button label="Record incident" variant="danger" loading={busy} disabled={!ok} onPress={() => void go()} />
    </Card>
  )
}
