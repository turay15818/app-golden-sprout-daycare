import React, { useState } from 'react'
import { TextInput, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { consentActive, needsAcknowledgement, needsSignature, type IncidentKind } from '../../domain/health/Health'
import type { ConsentView, HealthHub, IncidentView } from '../../application/careUseCases'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { clockTime, relativeDay } from '../format/format'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Icon, type IconName } from '../ui/Icon'
import { Badge } from '../ui/Pill'
import { Screen, Section } from '../ui/Screen'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

const kindLook: Record<IncidentKind, { label: string; icon: IconName }> = {
  bump: { label: 'Bump', icon: 'triangle-alert' }, fall: { label: 'Fall', icon: 'triangle-alert' }, bite: { label: 'Bite', icon: 'shield-alert' },
  illness: { label: 'Unwell', icon: 'thermometer' }, allergic: { label: 'Allergic reaction', icon: 'shield-alert' }, other: { label: 'Incident', icon: 'triangle-alert' },
}

export function HealthScreen() {
  const navigation = useNavigation()
  const { container, child } = useApp()
  const state = useAsync(() => (child ? container.getHealth.execute(child) : Promise.resolve(null)), [container, child?.id])
  const hub = state.data
  return (
    <Screen onBack={() => navigation.goBack()} title="Health and safety" gap={space[5]} refreshing={state.refreshing} onRefresh={state.refresh}>
      {state.loading && !hub ? <Loading /> : null}
      {state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : null}
      {child && hub ? <Hub hub={hub} reload={state.reload} /> : null}
    </Screen>
  )
}

function Hub({ hub, reload }: { hub: HealthHub; reload: () => void }) {
  const { c } = useTheme()
  const { container, child, session } = useApp()
  const now = container.clock.now()
  const unread = hub.incidents.filter((i) => needsAcknowledgement(i) && !i.waiting)
  const toSign = hub.consents.filter((x) => needsSignature(x, now))
  const activeConsents = hub.consents.filter((x) => consentActive(x, now))
  const first = child?.firstName ?? 'Your child'
  return (
    <>
      <Card tone={hub.attention ? 'sunSoft' : 'leafSoft'} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], borderColor: hub.attention ? c.sun : c.leaf }}>
        <Badge icon={hub.attention ? 'bell-ring' : 'shield-check'} tone={hub.attention ? 'sun' : 'leaf'} size={48} />
        <View style={{ flex: 1 }}>
          <Text variant="headline" style={{ color: c.ink }}>{hub.attention ? `${hub.attention} ${hub.attention === 1 ? 'thing needs' : 'things need'} you` : 'All clear'}</Text>
          <Text variant="footnote" style={{ color: c.ink }}>{hub.attention ? 'Read, sign or book below.' : `Nothing waiting for you. ${first}'s health record is up to date.`}</Text>
        </View>
      </Card>

      {hub.check ? (
        <Card tone={hub.fever ? 'berrySoft' : 'surface'} style={{ gap: space[3], borderColor: hub.fever ? c.berry : c.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
            <Badge icon="thermometer" tone={hub.fever ? 'berry' : 'leaf'} size={48} />
            <View style={{ flex: 1 }}>
              <Text variant="footnote" color="muted" weight="600" style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>Arrival health check</Text>
              <Text variant="title2">{hub.check.temperatureC.toFixed(1)} °C</Text>
            </View>
            <Chip tone={hub.fever ? 'berry' : 'leaf'} icon={hub.fever ? 'triangle-alert' : 'circle-check'} label={hub.fever ? 'Fever' : 'Well'} />
          </View>
          <Text variant="subhead" color="muted">{hub.fever ? 'The room team will call you. Please be ready to collect.' : `Checked at ${clockTime(hub.check.at)} by ${hub.check.by.split(' ')[0]}. ${hub.check.looksWell ? `${first} looked bright and well.` : ''}`}</Text>
        </Card>
      ) : null}

      {hub.allergies.length > 0 ? (
        <Card tone="berrySoft" style={{ flexDirection: 'row', gap: space[3], alignItems: 'center', borderColor: c.berry }}>
          <Icon name="shield-alert" size={22} color="berry" />
          <View style={{ flex: 1 }}>
            <Text variant="subhead" weight="700" style={{ color: c.berry }}>Allergy on file: {hub.allergies.join(', ')}</Text>
            <Text variant="footnote" style={{ color: c.ink }}>Every room sees this and meals are checked against it. Tell us if it changes.</Text>
          </View>
        </Card>
      ) : null}

      <Section title="Incident reports">
        {hub.incidents.length === 0 ? <Card><Empty icon="shield-check" title="No incidents" body={`Any bump, fall or illness will be written up here within minutes.`} /></Card> : (
          <View style={{ gap: space[3] }}>{hub.incidents.map((i) => <IncidentCard key={i.id} i={i} now={now} onDone={reload} />)}</View>
        )}
        {unread.length > 0 ? <Text variant="footnote" color="muted">Confirming tells the room you have read it. It does not close anything else.</Text> : null}
      </Section>

      <Section title="Medicine">
        {toSign.map((x) => <ConsentCard key={x.id} consent={x} guardianName={session?.guardian.name ?? ''} onDone={reload} />)}
        {activeConsents.length === 0 && toSign.length === 0 ? <Card><Text variant="subhead" color="muted">No medicine is being given. The room team can only give medicine you have signed for.</Text></Card> : null}
        {hub.consents.filter((x) => !needsSignature(x, now)).map((x) => (
          <Card key={x.id} style={{ gap: space[2] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
              <Badge icon="pill" tone="brand" size={40} />
              <View style={{ flex: 1 }}>
                <Text variant="headline">{x.medicine}</Text>
                <Text variant="footnote" color="muted">{x.dose}</Text>
              </View>
              <Chip tone={consentActive(x, now) ? 'leaf' : 'neutral'} label={x.waiting ? 'Sending soon' : consentActive(x, now) ? 'Active' : 'Finished'} icon={x.waiting ? 'clock' : undefined} />
            </View>
            <Text variant="footnote" color="muted">Signed by {x.signedBy} · {x.signedAt ? relativeDay(x.signedAt, now) : ''}</Text>
          </Card>
        ))}
        {hub.doses.length > 0 ? (
          <Card padded={false}>
            <Text variant="footnote" color="muted" weight="600" style={{ padding: space[4], paddingBottom: space[2], textTransform: 'uppercase', letterSpacing: 0.8 }}>Doses given</Text>
            {hub.doses.slice(0, 5).map((d) => (
              <View key={d.id} accessible style={{ flexDirection: 'row', gap: space[3], padding: space[4], borderTopWidth: 1, borderTopColor: c.line }}>
                <Icon name="syringe" size={18} color="muted" />
                <View style={{ flex: 1 }}>
                  <Text variant="subhead" weight="600">{d.medicine} · {d.dose}</Text>
                  <Text variant="footnote" color="muted">{relativeDay(d.givenAt, now)} {clockTime(d.givenAt)} · {d.givenBy.split(' ').slice(0, 2).join(' ')}{d.witnessedBy ? `, witnessed by ${d.witnessedBy.split(' ')[0]}` : ''}</Text>
                </View>
              </View>
            ))}
          </Card>
        ) : null}
      </Section>

      <Section title="Immunisations">
        <Card padded={false}>
          {hub.immunisations.map((m, i) => {
            const tone = m.status === 'given' ? 'leaf' : m.status === 'overdue' ? 'berry' : m.status === 'due' ? 'sun' : 'neutral'
            const label = m.status === 'given' ? 'Given' : m.status === 'overdue' ? 'Overdue' : m.status === 'due' ? 'Due soon' : 'Upcoming'
            return (
              <View key={m.id} accessible accessibilityLabel={`${m.vaccine}, ${label}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.line }}>
                <View style={{ flex: 1 }}>
                  <Text variant="body" weight="600">{m.vaccine}</Text>
                  <Text variant="footnote" color="muted">{m.givenOn ? `Given ${m.givenOn.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : `Due ${m.dueOn.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`}</Text>
                </View>
                <Chip tone={tone} label={label} />
              </View>
            )
          })}
        </Card>
        <Text variant="footnote" color="muted">Take the clinic card to the health centre for any overdue dose, then show it to the office to update the record.</Text>
      </Section>
    </>
  )
}

function IncidentCard({ i, now, onDone }: { i: IncidentView; now: Date; onDone: () => void }) {
  const { c } = useTheme()
  const { container, child } = useApp()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const look = kindLook[i.kind]
  const open = needsAcknowledgement(i) && !i.waiting
  const confirm = async () => {
    if (!child) return
    setBusy(true); setError(null)
    const r = await container.acknowledgeIncident.execute(child.id, i.id)
    setBusy(false)
    if (!r.ok) setError(r.error.message); else onDone()
  }
  return (
    <Card style={{ gap: space[3], borderColor: open ? c.sun : c.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
        <Badge icon={look.icon} tone={i.severity === 'moderate' ? 'berry' : 'sun'} size={44} />
        <View style={{ flex: 1 }}>
          <Text variant="headline">{i.severity ? `${look.label} · ${i.severity}` : look.label}</Text>
          <Text variant="footnote" color="muted">{relativeDay(i.at, now)} at {clockTime(i.at)} · reported by {i.staffName.split(' ')[0]}</Text>
        </View>
      </View>
      <View style={{ gap: 2 }}>
        <Text variant="footnote" color="muted" weight="600" style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>What happened</Text>
        <Text variant="subhead">{i.what}</Text>
      </View>
      <View style={{ gap: 2 }}>
        <Text variant="footnote" color="muted" weight="600" style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>What we did</Text>
        <Text variant="subhead">{i.firstAid}</Text>
      </View>
      {i.acknowledgedAt ? <Chip tone="leaf" icon="circle-check" label={`You confirmed ${(() => { const r = relativeDay(i.acknowledgedAt, now); return /^(Today|Yesterday)$/.test(r) ? r.toLowerCase() : r })()}`} /> : null}
      {i.waiting ? <Chip tone="sun" icon="clock" label="Confirmation saved, sending soon" /> : null}
      {open ? <Button label="I have read this" icon="check" loading={busy} onPress={() => void confirm()} /> : null}
      {error ? <Text variant="footnote" color="berry">{error}</Text> : null}
    </Card>
  )
}

function ConsentCard({ consent, guardianName, onDone }: { consent: ConsentView; guardianName: string; onDone: () => void }) {
  const { c } = useTheme()
  const { container, child } = useApp()
  const [name, setName] = useState(guardianName)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const sign = async () => {
    if (!child) return
    setBusy(true); setError(null)
    const r = await container.signConsent.execute(child.id, consent.id, name)
    setBusy(false)
    if (!r.ok) setError(r.error.message); else onDone()
  }
  const dates = `${consent.from.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} to ${consent.until.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
  return (
    <Card tone="sunSoft" style={{ gap: space[3], borderColor: c.sun }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
        <Badge icon="pill" tone="sun" size={44} />
        <View style={{ flex: 1 }}>
          <Text variant="headline" style={{ color: c.ink }}>{consent.medicine}</Text>
          <Text variant="footnote" style={{ color: c.ink }}>Asked by {consent.requestedBy.split(' ')[0]} · {dates}</Text>
        </View>
      </View>
      <View>
        <Text variant="subhead" style={{ color: c.ink }}>Dose: {consent.dose}</Text>
        <Text variant="subhead" style={{ color: c.ink }}>For: {consent.reason}</Text>
      </View>
      <Text variant="footnote" style={{ color: c.ink }}>By typing your name you allow the room team to give this medicine as written, and nothing else.</Text>
      <TextInput value={name} onChangeText={setName} placeholder="Type your full name" placeholderTextColor={c.faint} accessibilityLabel="Your full name to sign" autoCapitalize="words"
        style={{ minHeight: 48, borderRadius: radius.sm, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: space[4], color: c.ink, fontSize: 16 }} />
      {consent.waiting ? <Chip tone="sun" icon="clock" label="Signed, sending soon" /> : <Button label="Sign and allow" icon="check" loading={busy} onPress={() => void sign()} />}
      {error ? <Text variant="footnote" color="berry">{error}</Text> : null}
    </Card>
  )
}
