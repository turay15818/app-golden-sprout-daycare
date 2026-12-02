import React, { useEffect, useState } from 'react'
import { Linking, Pressable, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { ageLabel, type ChildFile, type ChildRow } from '../../domain/school/School'
import { space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Button } from '../ui/Button'
import { PhotoAvatar } from './PhotoAvatar'
import { takePhoto } from './capture'
import { said } from './said'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Field } from '../ui/Field'
import { Icon } from '../ui/Icon'
import { Screen, Section } from '../ui/Screen'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

const ini = (k: { firstName: string; lastName: string }) => `${k.firstName[0] ?? ''}${k.lastName[0] ?? ''}`.toUpperCase()
const call = (phone: string) => void Linking.openURL(`tel:${phone.replace(/\s/g, '')}`)

/** Every child the signed-in account may see. A teacher's list is their own room; the server decides. */
export function StaffChildren() {
  const { container } = useApp()
  const navigation = useNavigation()
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 300); return () => clearTimeout(t) }, [q]) // not one request per keystroke
  const list = useAsync<ChildRow[]>(() => container.school.children(term || undefined), [container, term])
  return (
    <Screen tab title="Children" eyebrow={list.data ? `${list.data.length} ${list.data.length === 1 ? 'child' : 'children'}` : 'Directory'} refreshing={list.refreshing} onRefresh={list.refresh} gap={space[3]}>
      <Field label="Search children" value={q} onChangeText={setQ} placeholder="Search by name" autoCorrect={false} returnKeyType="search" />
      {list.loading && !list.data ? <Loading /> : list.error && !list.data ? <ErrorState message={list.error} onRetry={list.reload} /> : !list.data?.length ? <Empty icon="baby" title="No children found" body={term ? 'Try a different name.' : 'No children are enrolled yet.'} /> : list.data.map((k) => (
        <Pressable key={k.id} accessibilityRole="button" accessibilityLabel={`${k.firstName} ${k.lastName}`} onPress={() => navigation.navigate('StaffChild', { childId: k.id })}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
            <PhotoAvatar childId={k.id} photoId={k.photoId} label={ini(k)} size={48} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="headline" lines={1}>{k.firstName} {k.lastName}</Text>
              <Text variant="footnote" color="muted" lines={1}>{k.roomName ?? 'No room'} · {ageLabel(k.ageMonths)}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[1] }}>
                {k.allergies.length ? <Chip label="Allergy" tone="berry" /> : null}
                {k.onMedicine ? <Chip label="Medicine" tone="sun" /> : null}
                {k.status !== 'active' ? <Chip label={k.status} /> : null}
              </View>
            </View>
            <Icon name="chevron-right" color="muted" />
          </Card>
        </Pressable>
      ))}
    </Screen>
  )
}

/** One child's file: who to call, what to watch for, what medicine they are on. */
export function StaffChild({ route }: { route: { params: { childId: string } } }) {
  const { container } = useApp()
  const navigation = useNavigation()
  const { session } = useApp()
  const f = useAsync<ChildFile>(() => container.school.childFile(route.params.childId), [container, route.params.childId])
  const k = f.data?.child
  const mayPhoto = session?.role === 'owner' || session?.role === 'manager' || session?.role === 'frontdesk' // the server allows the same three
  const [bust, setBust] = useState(0)
  const [photoMsg, setPhotoMsg] = useState<{ text: string; bad?: boolean } | null>(null)
  const [uploading, setUploading] = useState(false)
  const addPhoto = async (from: 'camera' | 'library') => {
    if (uploading) return
    setPhotoMsg(null)
    try {
      const file = await takePhoto(from)
      if (!file) return
      setUploading(true)
      await container.school.uploadPhoto(route.params.childId, file)
      setPhotoMsg({ text: 'Photo saved' }); setBust(Date.now()); f.refresh()
    } catch (e) { setPhotoMsg({ text: (e as { status?: number }).status === undefined ? (e as Error).message : said(e), bad: true }) } finally { setUploading(false) }
  }
  const primary = f.data?.photos.find((p) => p.isPrimary)?.id ?? f.data?.photos[0]?.id ?? null
  return (
    <Screen onBack={() => navigation.goBack()} title={k ? k.firstName : 'Child'} gap={space[5]}>
      {f.loading && !f.data ? <Loading /> : f.error && !f.data ? <ErrorState message={f.error} onRetry={f.reload} /> : f.data && k ? (
        <>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[4] }}>
            <PhotoAvatar childId={k.id} photoId={primary} label={ini(k)} size={64} bust={bust} />
            <View style={{ flex: 1 }}><Text variant="title3">{k.firstName} {k.lastName}</Text><Text variant="subhead" color="muted">{k.roomName ?? 'No room'} · {ageLabel(k.ageMonths)}</Text></View>
          </Card>
          {mayPhoto ? (
            <View style={{ gap: space[2] }}>
              <View style={{ flexDirection: 'row', gap: space[2] }}>
                <View style={{ flex: 1 }}><Button label="Take photo" icon="camera" loading={uploading} onPress={() => void addPhoto('camera')} /></View>
                <View style={{ flex: 1 }}><Button label="Choose photo" icon="image" variant="tonal" disabled={uploading} onPress={() => void addPhoto('library')} /></View>
              </View>
              {photoMsg ? <Text variant="footnote" color={photoMsg.bad ? 'berry' : 'leaf'}>{photoMsg.text}</Text> : null}
            </View>
          ) : null}
          {f.data.allergies.length ? (
            <Section title="Allergies">
              {f.data.allergies.map((a) => <Card key={a.id} tone="berrySoft"><Text variant="headline" color="berry">{a.name} · {a.severity.replace('_', ' ')}</Text>{a.reaction ? <Text variant="subhead">{a.reaction}</Text> : null}{a.actionPlan ? <Text variant="footnote" color="muted">Plan: {a.actionPlan}</Text> : null}</Card>)}
            </Section>
          ) : null}
          {f.data.medications.length ? (
            <Section title="Medicine">
              {f.data.medications.map((m) => <Card key={m.id} tone="sunSoft"><Text variant="headline">{m.name} · {m.dose}</Text><Text variant="subhead">{m.schedule}</Text>{m.instructions ? <Text variant="footnote" color="muted">{m.instructions}</Text> : null}</Card>)}
            </Section>
          ) : null}
          <Section title="Family and contacts">
            {f.data.people.map((p) => (
              <Card key={p.personId} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="headline">{p.fullName}</Text>
                  <Text variant="footnote" color="muted">{p.relationship}{p.isGuardian ? ' · guardian' : ''}{p.isEmergencyContact ? ' · emergency' : ''}{p.canPickup ? ' · may collect' : ''}</Text>
                </View>
                {p.phone ? <Pressable accessibilityRole="button" accessibilityLabel={`Call ${p.fullName}`} onPress={() => call(p.phone)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name="phone" color="brand" /></Pressable> : null}
              </Card>
            ))}
          </Section>
        </>
      ) : null}
    </Screen>
  )
}
