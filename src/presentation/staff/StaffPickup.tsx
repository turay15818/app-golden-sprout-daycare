import React, { useCallback, useState } from 'react'
import { View } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { isPickupCode, type CodeHit, type Kid, type PickupBoard, type ReleaseBy } from '../../domain/school/School'
import { space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { PhotoAvatar } from './PhotoAvatar'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Field } from '../ui/Field'
import { Screen, Section } from '../ui/Screen'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'
import { PassScanner } from './PassScanner'
import { said } from './said'

const ini = (k: Kid) => `${k.firstName[0] ?? ''}${k.lastName[0] ?? ''}`.toUpperCase()

/** The door. A parent reads out their six digits, or the desk picks a known adult; the child is released and the parent is told. */
export function StaffPickup() {
  const { container, session } = useApp()
  const mayOverride = session?.role === 'owner' || session?.role === 'manager' // the server refuses anyone else; so the button is not offered
  const [scanning, setScanning] = useState(false)
  const board = useAsync<PickupBoard>(() => container.school.pickup(), [container])
  useFocusEffect(useCallback(() => { const t = setInterval(board.refresh, 15_000); return () => clearInterval(t) }, [board.refresh]))
  const [code, setCode] = useState('')
  const [hit, setHit] = useState<CodeHit | null>(null)
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [other, setOther] = useState<string | null>(null)   // child id being released to someone not on the list
  const [name, setName] = useState('')
  const [rel, setRel] = useState('')

  const find = async () => {
    if (!isPickupCode(code) || busy) return
    setBusy(true); setMsg(null); setHit(null)
    try { setHit(await container.school.lookupCode(code)) } catch (e) { setMsg({ text: (e as { status?: number }).status === 404 ? 'That code is not recognised. Check the six digits with the parent.' : said(e), bad: true }) } finally { setBusy(false) }
  }
  const scanned = async (payload: string) => {
    setScanning(false); setBusy(true); setMsg(null); setHit(null)
    try { setHit(await container.school.lookupPass(payload)) } catch (e) { setMsg({ text: said(e), bad: true }) } finally { setBusy(false) }
  }
  const release = async (ids: ReadonlyArray<string>, by: ReleaseBy, who: string) => {
    if (busy) return
    setBusy(true); setMsg(null)
    try {
      const n = await container.school.release(ids, by)
      setMsg({ text: n ? `Released to ${who}` : 'Nothing to release: already collected.' }); setHit(null); setCode(''); setOther(null); setName(''); setRel(''); board.refresh()
    } catch (e) { setMsg({ text: said(e), bad: true }) } finally { setBusy(false) }
  }

  return (
    <Screen tab title="Pickup" eyebrow={board.data ? `${board.data.here.length} still here` : 'Collection desk'} refreshing={board.refreshing} onRefresh={board.refresh} gap={space[4]}>
      {msg ? <Card tone={msg.bad ? 'berrySoft' : 'leafSoft'}><Text variant="subhead" color={msg.bad ? 'berry' : 'leaf'}>{msg.text}</Text></Card> : null}
      <Card style={{ gap: space[3] }}>
        <Text variant="headline">Parent's code</Text>
        <Field label="Pickup code" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} placeholder="6 digits" keyboardType="number-pad" maxLength={6} returnKeyType="search" onSubmitEditing={() => void find()} style={{ letterSpacing: 6, fontSize: 24, textAlign: 'center' }} />
        <Button label="Find children" icon="check" loading={busy && !hit} disabled={!isPickupCode(code)} onPress={() => void find()} />
        <Button label="Scan the parent's QR" icon="qr-code" variant="tonal" onPress={() => setScanning(true)} />
      </Card>

      {hit ? (
        <Card tone="brandTint" style={{ gap: space[3] }}>
          <Text variant="headline">{hit.person.name}</Text>
          {hit.children.map((k) => (
            <View key={k.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
              <PhotoAvatar childId={k.id} photoId={k.photoId} label={ini(k)} size={44} />
              <View style={{ flex: 1 }}><Text variant="headline" lines={1}>{k.name}</Text><Text variant="footnote" color="muted">{k.relationship} · {k.state === 'present' ? 'here now' : k.state === 'out' ? 'already collected' : 'not signed in'}</Text></View>
            </View>
          ))}
          {hit.notHere.length ? <Text variant="footnote" color="muted">Not here today: {hit.notHere.map((n) => n.name).join(', ')}</Text> : null}
          {hit.children.some((k) => k.state === 'present') ? (
            <Button label={`Release ${hit.children.filter((k) => k.state === 'present').length > 1 ? 'all' : ''} to ${hit.person.name.split(' ')[0]}`.replace('  ', ' ')} icon="check" loading={busy} onPress={() => void release(hit.children.filter((k) => k.state === 'present').map((k) => k.id), { personId: hit.person.id, verifiedBy: 'code' }, hit.person.name)} />
          ) : <Text variant="subhead" color="muted">No child of theirs is here to release.</Text>}
        </Card>
      ) : null}

      <Section title="Still here">
        {board.loading && !board.data ? <Loading /> : board.error && !board.data ? <ErrorState message={board.error} onRetry={board.reload} /> : !board.data?.here.length ? (
          <Empty icon="shield-check" title="Everyone has been collected" body="Children appear here until a parent collects them." />
        ) : board.data.here.map((k) => (
          <Card key={k.id} style={{ gap: space[3] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
              <PhotoAvatar childId={k.id} photoId={k.photoId} label={ini(k)} size={44} />
              <View style={{ flex: 1 }}><Text variant="headline" lines={1}>{k.name}</Text><Text variant="footnote" color="muted">{k.roomName}</Text></View>
              {k.allergies.length ? <Chip label="Allergy" tone="berry" /> : null}
            </View>
            {other === k.id ? (
              <View style={{ gap: space[2] }}>
                <Text variant="footnote" color="muted">Someone not on the list: check their photo ID first.</Text>
                <Field label="Their full name" value={name} onChangeText={setName} placeholder="Full name" maxLength={150} />
                <Field label="Relationship" value={rel} onChangeText={setRel} placeholder="Relationship (uncle, neighbour…)" maxLength={50} />
                <Button label="Release with photo ID" icon="check" loading={busy} disabled={name.trim().length < 2} onPress={() => void release([k.id], { name: name.trim(), relationship: rel.trim() || undefined, verifiedBy: 'photo_id' }, name.trim())} />
                <Button label="Cancel" variant="plain" onPress={() => setOther(null)} />
              </View>
            ) : (
              <View style={{ gap: space[2] }}>
                {k.people.map((p) => <Button key={p.id} label={`${p.name} · ${p.relationship}`} variant="tonal" disabled={busy} onPress={() => void release([k.id], { personId: p.id, verifiedBy: 'known' }, p.name)} />)}
                {mayOverride ? <Button label="Someone else" variant="plain" onPress={() => { setOther(k.id); setName(''); setRel('') }} /> : null}
              </View>
            )}
          </Card>
        ))}
      </Section>
      <PassScanner visible={scanning} onPass={(p) => void scanned(p)} onClose={() => setScanning(false)} />
    </Screen>
  )
}
