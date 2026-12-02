import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, Switch, View } from 'react-native'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { canStartMessage, type ChildRow, type GuardianOf, type InboxThread } from '../../domain/school/School'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Field } from '../ui/Field'
import { Icon } from '../ui/Icon'
import { Screen, Section } from '../ui/Screen'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'
import { said } from './said'

const when = (iso: string) => { const d = new Date(iso); if (Number.isNaN(d.getTime())) return ''; const today = new Date().toDateString() === d.toDateString(); return today ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : `${d.getDate()}/${d.getMonth() + 1}` }

/** Conversations with parents. Parents can always write; whether staff may start one is the owner's switch. */
export function StaffMessages() {
  const { container, session } = useApp()
  const { c } = useTheme()
  const navigation = useNavigation()
  const list = useAsync(() => container.school.inbox(), [container])
  const policy = useAsync(() => container.school.messagingPolicy(), [container])
  const [flipping, setFlipping] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  useFocusEffect(useCallback(() => { list.refresh(); const t = setInterval(list.refresh, 20_000); return () => clearInterval(t) }, [list.refresh])) // eslint-disable-line react-hooks/exhaustive-deps
  const role = session?.role ?? 'teacher'
  const may = canStartMessage(role, policy.data === true)
  const owns = role === 'owner' || role === 'manager'

  const flip = async (on: boolean) => {
    if (flipping) return
    setFlipping(true); setProblem(null)
    try { await container.school.setMessagingPolicy(on); policy.reload() } catch (e) { setProblem(said(e)) } finally { setFlipping(false) }
  }

  return (
    <Screen tab title="Chat" eyebrow="Parents" refreshing={list.refreshing} onRefresh={list.refresh} gap={space[3]}
      right={may ? <Pressable accessibilityRole="button" accessibilityLabel="New message" onPress={() => navigation.navigate('StaffNewMessage')} hitSlop={8} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" color="onBrand" /></Pressable> : undefined}>
      {owns ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="headline">Staff may message parents</Text>
            <Text variant="footnote" color="muted">{policy.data ? 'Teachers and the front desk can start conversations.' : 'Teachers and the front desk can reply, but not start.'}</Text>
          </View>
          <Switch accessibilityLabel="Staff may message parents" value={policy.data === true} disabled={flipping || policy.data === null} onValueChange={(v) => void flip(v)} trackColor={{ true: c.brand, false: c.line }} />
        </Card>
      ) : null}
      {problem ? <Card tone="berrySoft"><Text variant="subhead" color="berry">{problem}</Text></Card> : null}
      {list.loading && !list.data ? <Loading /> : list.error && !list.data ? <ErrorState message={list.error} onRetry={list.reload} /> : !list.data?.length ? (
        <Empty icon="message-circle" title="No messages yet" body={may ? 'Tap + to message a parent. Parents can message you any time.' : 'When a parent writes about a child, it appears here and you can reply.'} />
      ) : list.data.map((m) => (
        <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={`${m.parentName} about ${m.childName}${m.unread ? `, ${m.unread} unread` : ''}`} onPress={() => navigation.navigate('StaffThread', { threadId: m.id, title: m.parentName })}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
            <Avatar label={m.parentName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()} size={48} tone={m.unread ? 'sunSoft' : 'brandTint'} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[2] }}>
                <Text variant="headline" lines={1} style={{ flex: 1 }}>{m.parentName}</Text>
                <Text variant="footnote" color="muted">{when(m.lastAt)}</Text>
              </View>
              <Text variant="footnote" color="muted" lines={1}>About {m.childName}{m.roomName ? ` · ${m.roomName}` : ''} · {m.subject}</Text>
              <Text variant="subhead" color={m.unread ? 'ink' : 'muted'} weight={m.unread ? '600' : undefined} lines={1}>{m.lastFrom === 'staff' ? 'You: ' : ''}{m.lastText ?? ''}</Text>
            </View>
            {m.unread ? <View style={{ minWidth: 24, height: 24, borderRadius: 12, backgroundColor: c.berry, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}><Text variant="caption" weight="700" style={{ color: c.onBrand }}>{m.unread}</Text></View> : null}
          </Card>
        </Pressable>
      ))}
    </Screen>
  )
}

/** One conversation. Staff can always reply; opening it marks the parent's messages read. */
export function StaffThread({ route }: { route: { params: { threadId: string; title: string } } }) {
  const { container } = useApp()
  const { c } = useTheme()
  const navigation = useNavigation()
  const t = useAsync<InboxThread>(() => container.school.inboxThread(route.params.threadId), [container, route.params.threadId])
  useFocusEffect(useCallback(() => { const i = setInterval(t.refresh, 15_000); return () => clearInterval(i) }, [t.refresh]))
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const sending = useRef(false)
  const send = async () => {
    const body = text.trim()
    if (!body || sending.current) return
    sending.current = true; setBusy(true); setErr(null)
    try { await container.school.reply(route.params.threadId, body); setText(''); t.refresh() } catch (e) { setErr(said(e)) } finally { sending.current = false; setBusy(false) }
  }
  return (
    <Screen onBack={() => navigation.goBack()} title={route.params.title} gap={space[3]}>
      {t.loading && !t.data ? <Loading /> : t.error && !t.data ? <ErrorState message={t.error} onRetry={t.reload} /> : t.data ? (
        <>
          <Card tone="brandTint"><Text variant="subhead" weight="600">{t.data.subject}</Text><Text variant="footnote" color="muted">About {t.data.childName}</Text></Card>
          {t.data.messages.map((m) => {
            const mine = m.from === 'staff'
            return (
              <View key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '84%', backgroundColor: mine ? c.brand : c.surface2, borderRadius: radius.md, padding: space[3], gap: 2 }}>
                {!mine || m.authorName ? <Text variant="caption" style={{ color: mine ? c.onBrand : c.muted }}>{mine ? (m.authorName ?? 'Staff') : t.data!.parentName}</Text> : null}
                <Text variant="body" style={{ color: mine ? c.onBrand : c.ink }}>{m.text}</Text>
                <Text variant="caption" style={{ color: mine ? c.onBrand : c.muted, alignSelf: 'flex-end' }}>{when(m.at)}</Text>
              </View>
            )
          })}
          {err ? <Text variant="footnote" color="berry">{err}</Text> : null}
          <Field label="Your reply" value={text} onChangeText={setText} placeholder="Write a reply" multiline maxLength={2000} />
          <Button label="Send" icon="send" loading={busy} disabled={!text.trim()} onPress={() => void send()} />
        </>
      ) : null}
    </Screen>
  )
}

/** Start a conversation: pick a child, pick a parent, write. Only reachable while the switch allows it (or for owner and manager). */
export function StaffNewMessage() {
  const { container } = useApp()
  const navigation = useNavigation()
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  useEffect(() => { const x = setTimeout(() => setTerm(q.trim()), 300); return () => clearTimeout(x) }, [q])
  const kids = useAsync<ChildRow[]>(() => container.school.children(term || undefined), [container, term])
  const [kid, setKid] = useState<ChildRow | null>(null)
  const [guardians, setGuardians] = useState<GuardianOf[] | null>(null)
  const [who, setWho] = useState<GuardianOf | null>(null)
  const [subject, setSubject] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const pick = async (k: ChildRow) => {
    setKid(k); setWho(null); setGuardians(null); setErr(null)
    try { const g = await container.school.guardiansOf(k.id); setGuardians(g); if (g.length === 1) setWho(g[0]) } catch (e) { setErr(said(e)) }
  }
  const send = async () => {
    if (!kid || !who || busy) return
    setBusy(true); setErr(null)
    try {
      const id = await container.school.startConversation({ childId: kid.id, personId: who.personId, subject: subject.trim(), text: text.trim() })
      navigation.goBack(); navigation.navigate('StaffThread', { threadId: id, title: who.name })
    } catch (e) { setErr((e as { code?: string }).code === 'MESSAGING_OFF' ? 'The owner has switched off staff-started messages. You can still reply to parents.' : said(e)) } finally { setBusy(false) }
  }

  return (
    <Screen onBack={() => navigation.goBack()} title="New message" gap={space[4]}>
      {!kid ? (
        <Section title="Which child is it about?">
          <Field label="Search children" value={q} onChangeText={setQ} placeholder="Search by name" autoCorrect={false} />
          {kids.loading && !kids.data ? <Loading /> : kids.error && !kids.data ? <ErrorState message={kids.error} onRetry={kids.reload} /> : (kids.data ?? []).slice(0, 30).map((k) => (
            <Pressable key={k.id} accessibilityRole="button" accessibilityLabel={`${k.firstName} ${k.lastName}`} onPress={() => void pick(k)}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}><Avatar label={`${k.firstName[0] ?? ''}${k.lastName[0] ?? ''}`} size={44} /><View style={{ flex: 1 }}><Text variant="headline">{k.firstName} {k.lastName}</Text><Text variant="footnote" color="muted">{k.roomName ?? 'No room'}</Text></View></Card>
            </Pressable>
          ))}
        </Section>
      ) : (
        <>
          <Card tone="brandTint" style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
            <View style={{ flex: 1 }}><Text variant="headline">{kid.firstName} {kid.lastName}</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Choose a different child" onPress={() => { setKid(null); setWho(null); setGuardians(null) }}><Text variant="subhead" color="brand">Change</Text></Pressable>
          </Card>
          {guardians === null && !err ? <Loading /> : guardians && guardians.length === 0 ? <Text variant="subhead" color="muted">No parent is linked to {kid.firstName} yet.</Text> : guardians && guardians.length > 1 ? (
            <Section title="Which parent?">
              {guardians.map((g) => <Button key={g.personId} label={g.name} variant={who?.personId === g.personId ? 'primary' : 'tonal'} onPress={() => setWho(g)} />)}
            </Section>
          ) : null}
          {who ? (
            <>
              <Field label="Title" value={subject} onChangeText={setSubject} placeholder="Title, for example: Nap time today" maxLength={120} />
              <Field label="Message" value={text} onChangeText={setText} placeholder={`Write to ${who.name.split(' ')[0]}`} multiline maxLength={2000} />
              <Button label="Send" icon="send" loading={busy} disabled={!subject.trim() || !text.trim()} onPress={() => void send()} />
            </>
          ) : null}
        </>
      )}
      {err ? <Text variant="footnote" color="berry">{err}</Text> : null}
    </Screen>
  )
}
