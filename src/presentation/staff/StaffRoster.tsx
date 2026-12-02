import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { countStates, filterKids, reconcile, reasonLabel, withState, ageLabel, type Filter, type Kid, type Reason, type Roster } from '../../domain/school/School'
import { useTheme } from '../design/theme'
import { space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { PhotoAvatar } from './PhotoAvatar'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Screen } from '../ui/Screen'
import { Segmented } from '../ui/Segmented'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'
import { said } from './said'

const initialsOf = (k: Kid) => `${k.firstName[0] ?? ''}${k.lastName[0] ?? ''}`.toUpperCase()
const reasons: ReadonlyArray<Reason> = ['sick', 'family', 'travel', 'other']
const stateTone = { expected: 'neutral', present: 'leaf', out: 'brand', absent: 'berry' } as const
const stateWord = { expected: 'Expected', present: 'In', out: 'Collected', absent: 'Absent' } as const

/** The room board: who is here, who is not, and the two taps that matter at the door. `roomId` empty = whatever this account may see (a teacher's own room). */
export function RoomBoard({ roomId, title, onBack }: { roomId?: string; title: string; onBack?: () => void }) {
  const { container } = useApp()
  const { c } = useTheme()
  const roster = useAsync<Roster>(() => container.school.roster(roomId), [container, roomId])
  const [kids, setKids] = useState<Kid[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [asking, setAsking] = useState<string | null>(null)   // child whose absence reason is being chosen
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set())
  const [problem, setProblem] = useState<string | null>(null)
  const inFlight = useRef(new Set<string>())                    // a second tap on the same child waits for the first

  useEffect(() => { if (roster.data) setKids((cur) => reconcile(roster.data!.children, cur, inFlight.current)) }, [roster.data])
  useFocusEffect(useCallback(() => { const t = setInterval(roster.refresh, 20_000); return () => clearInterval(t) }, [roster.refresh]))

  const change = async (k: Kid, status: 'present' | 'absent' | 'expected', reason?: Reason) => {
    if (inFlight.current.has(k.id)) return
    inFlight.current.add(k.id); setBusy(new Set(inFlight.current)); setProblem(null); setAsking(null)
    const before = kids
    setKids((cur) => withState(cur, k.id, status === 'present' ? 'present' : status, reason ?? null))
    try { await container.school.mark(k.id, { status, reason }) } catch (e) {
      setKids(before)
      setProblem(said(e))
    } finally { inFlight.current.delete(k.id); setBusy(new Set(inFlight.current)); roster.refresh() }
  }
  const signInAll = async () => {
    const ids = kids.filter((k) => k.state === 'expected').map((k) => k.id)
    if (!ids.length) return
    const before = kids
    ids.forEach((id) => inFlight.current.add(id)); setBusy(new Set(inFlight.current))
    setProblem(null); setKids((cur) => cur.map((k) => (k.state === 'expected' ? { ...k, state: 'present' as const } : k)))
    try { await container.school.signInMany(ids) } catch (e) { setKids(before); setProblem(said(e)) } finally { ids.forEach((id) => inFlight.current.delete(id)); setBusy(new Set(inFlight.current)); roster.refresh() }
  }

  const n = countStates(kids)
  const shown = filterKids(kids, filter)
  const filters = [{ value: 'all' as const, label: `All ${n.all}` }, { value: 'expected' as const, label: `Due ${n.expected}` }, { value: 'present' as const, label: `In ${n.present}` }, { value: 'absent' as const, label: `Absent ${n.absent}` }]

  return (
    <Screen tab={!onBack} onBack={onBack} title={title} eyebrow={roster.data ? `${n.present} in · ${n.expected} to come` : 'Room'} refreshing={roster.refreshing} onRefresh={roster.refresh} gap={space[4]}>
      {roster.loading && !roster.data ? <Loading /> : roster.error && !roster.data ? <ErrorState message={roster.error} onRetry={roster.reload} /> : (
        <>
          <Segmented options={filters} value={filter} onChange={setFilter} />
          {n.expected > 0 && filter !== 'absent' ? <Button label={`Sign in all ${n.expected} due`} icon="check" variant="tonal" onPress={() => void signInAll()} /> : null}
          {problem ? <Card tone="berrySoft"><Text variant="subhead" color="berry">{problem}</Text></Card> : null}
          {shown.length === 0 ? <Empty icon="users" title="Nobody here" body={filter === 'all' ? 'No children are in this room today.' : 'No children match this view.'} /> : shown.map((k) => (
            <Card key={k.id} style={{ gap: space[3] }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                <PhotoAvatar childId={k.id} photoId={k.photoId} label={initialsOf(k)} size={48} tone={k.state === 'absent' ? 'berrySoft' : k.state === 'present' ? 'leafSoft' : 'brandTint'} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="headline" lines={1}>{k.name}</Text>
                  <Text variant="footnote" color="muted" lines={1}>{ageLabel(k.ageMonths)}{k.state === 'absent' && k.absenceReason ? ` · ${reasonLabel[k.absenceReason]}` : k.state === 'out' && k.collectedBy ? ` · with ${k.collectedBy}` : ''}</Text>
                </View>
                <Chip label={stateWord[k.state]} tone={stateTone[k.state]} />
              </View>
              {k.allergies.length || k.onMedicine ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
                  {k.allergies.length ? <Chip label={`Allergy: ${k.allergies.join(', ')}`} tone="berry" icon="triangle-alert" /> : null}
                  {k.onMedicine ? <Chip label="On medicine" tone="sun" icon="pill" /> : null}
                </View>
              ) : null}
              {asking === k.id ? (
                <View style={{ gap: space[2] }}>
                  <Text variant="footnote" color="muted">Why is {k.firstName} absent?</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
                    {reasons.map((r) => (
                      <Pressable key={r} accessibilityRole="button" accessibilityLabel={reasonLabel[r]} onPress={() => void change(k, 'absent', r)} style={{ paddingHorizontal: space[4], height: 44, borderRadius: 22, justifyContent: 'center', backgroundColor: c.berrySoft }}>
                        <Text variant="subhead" color="berry" weight="600">{reasonLabel[r]}</Text>
                      </Pressable>
                    ))}
                    <Pressable accessibilityRole="button" accessibilityLabel="Cancel" onPress={() => setAsking(null)} style={{ paddingHorizontal: space[4], height: 44, justifyContent: 'center' }}><Text variant="subhead" color="muted">Cancel</Text></Pressable>
                  </View>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: space[2] }}>
                  {k.state === 'expected' ? <>
                    <View style={{ flex: 1 }}><Button label="Sign in" icon="check" disabled={busy.has(k.id)} onPress={() => void change(k, 'present')} /></View>
                    <View style={{ flex: 1 }}><Button label="Absent" variant="plain" disabled={busy.has(k.id)} onPress={() => setAsking(k.id)} /></View>
                  </> : k.state === 'present' || k.state === 'absent' ? (
                    <View style={{ flex: 1 }}><Button label="Undo" variant="plain" disabled={busy.has(k.id)} onPress={() => void change(k, 'expected')} /></View>
                  ) : null}
                </View>
              )}
            </Card>
          ))}
        </>
      )}
    </Screen>
  )
}

/** The teacher's Room tab. The server limits the list to their room; a manager or owner sees everyone here too. */
export function StaffRoom() { return <RoomBoard title="Room" /> }

/** Pushed from the dashboard: one room of the school. */
export function StaffRoster({ route }: { route: { params: { roomId: string; title: string } } }) {
  const navigation = useNavigation()
  return <RoomBoard roomId={route.params.roomId} title={route.params.title} onBack={() => navigation.goBack()} />
}
