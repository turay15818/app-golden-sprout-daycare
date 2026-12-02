import React, { useEffect, useState } from 'react'
import { Linking, Pressable, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { isoDay } from '../../domain/school/dates'
import { le, parseLeones, payMethods, type Family, type FamilyRow, type Invoice, type PayMethod } from '../../domain/school/School'
import { space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Field } from '../ui/Field'
import { Icon } from '../ui/Icon'
import { Screen, Section } from '../ui/Screen'
import { Segmented } from '../ui/Segmented'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'
import { said } from './said'

const tone = { paid: 'leaf', overdue: 'berry', partial: 'sun', due: 'neutral' } as const

/** Families, with who owes what. Open one to take a payment. */
export function StaffFees() {
  const { container } = useApp()
  const navigation = useNavigation()
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 300); return () => clearTimeout(t) }, [q])
  const list = useAsync<FamilyRow[]>(() => container.school.families(term), [container, term])
  const rows = [...(list.data ?? [])].sort((a, b) => b.balance - a.balance)
  const owed = rows.reduce((n, r) => n + Math.max(0, r.balance), 0)
  return (
    <Screen tab title="Fees" eyebrow={list.data ? `${le(owed)} outstanding` : 'Families'} refreshing={list.refreshing} onRefresh={list.refresh} gap={space[3]}>
      <Field label="Search families" value={q} onChangeText={setQ} placeholder="Search by parent or child" autoCorrect={false} returnKeyType="search" />
      {list.loading && !list.data ? <Loading /> : list.error && !list.data ? <ErrorState message={list.error} onRetry={list.reload} /> : !rows.length ? <Empty icon="wallet" title="No families found" body={term ? 'Try a different name.' : 'Families appear once children are enrolled.'} /> : rows.map((f) => (
        <Pressable key={f.id} accessibilityRole="button" accessibilityLabel={`${f.fullName}, owes ${le(Math.max(0, f.balance))}`} onPress={() => navigation.navigate('StaffFamily', { familyId: f.id })}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="headline" lines={1}>{f.fullName}</Text>
              <Text variant="footnote" color="muted" lines={1}>{f.children.join(', ')}</Text>
            </View>
            {f.balance > 0 ? <Chip label={le(f.balance)} tone="berry" /> : <Chip label="Paid up" tone="leaf" />}
            <Icon name="chevron-right" color="muted" />
          </Card>
        </Pressable>
      ))}
    </Screen>
  )
}

/** A family's ledger. Record a payment against an open invoice; owners and managers can also add a charge. */
export function StaffFamily({ route }: { route: { params: { familyId: string } } }) {
  const { container, session } = useApp()
  const navigation = useNavigation()
  const f = useAsync<Family>(() => container.school.family(route.params.familyId), [container, route.params.familyId])
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null)
  const [paying, setPaying] = useState<Invoice | null>(null)
  const [charging, setCharging] = useState(false)
  const done = (text: string, bad?: boolean) => { setMsg({ text, bad }); if (!bad) { setPaying(null); setCharging(false); f.refresh() } }
  const canCharge = session?.role === 'owner' || session?.role === 'manager'
  const open = f.data?.fees.invoices.filter((i) => i.balance > 0) ?? []
  return (
    <Screen onBack={() => navigation.goBack()} title={f.data?.person.fullName ?? 'Family'} gap={space[4]}>
      {f.loading && !f.data ? <Loading /> : f.error && !f.data ? <ErrorState message={f.error} onRetry={f.reload} /> : f.data ? (
        <>
          {msg ? <Card tone={msg.bad ? 'berrySoft' : 'leafSoft'}><Text variant="subhead" color={msg.bad ? 'berry' : 'leaf'}>{msg.text}</Text></Card> : null}
          <Card style={{ gap: space[1] }}>
            <Text variant="footnote" color="muted">Balance</Text>
            <Text variant="number" color={f.data.fees.totals.balance > 0 ? 'berry' : 'leaf'}>{le(f.data.fees.totals.balance)}</Text>
            {f.data.fees.totals.overdue > 0 ? <Text variant="footnote" color="berry">{le(f.data.fees.totals.overdue)} overdue</Text> : null}
            {f.data.person.phone ? <Button label={`Call ${f.data.person.fullName.split(' ')[0]}`} icon="phone" variant="plain" onPress={() => void Linking.openURL(`tel:${f.data!.person.phone.replace(/\s/g, '')}`)} /> : null}
          </Card>

          {paying ? <PayForm invoice={paying} onDone={done} onCancel={() => setPaying(null)} /> : charging ? <ChargeForm kids={f.data.children} onDone={done} onCancel={() => setCharging(false)} /> : (
            <>
              <Section title="To pay">
                {open.length === 0 ? <Text variant="subhead" color="muted">Nothing outstanding.</Text> : open.map((i) => (
                  <Card key={i.id} style={{ gap: space[2] }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
                      <View style={{ flex: 1 }}><Text variant="headline" lines={1}>{i.description}</Text><Text variant="footnote" color="muted">{i.child} · {i.number} · due {i.dueOn}</Text></View>
                      <Chip label={i.status} tone={tone[i.status]} />
                    </View>
                    <Text variant="title3">{le(i.balance)}<Text variant="subhead" color="muted"> of {le(i.net)}</Text></Text>
                    <Button label="Record payment" icon="banknote" onPress={() => { setMsg(null); setPaying(i) }} />
                  </Card>
                ))}
                {canCharge ? <Button label="Add a charge" icon="plus" variant="plain" onPress={() => { setMsg(null); setCharging(true) }} /> : null}
              </Section>
              {f.data.fees.payments.length ? (
                <Section title="Payments">
                  {f.data.fees.payments.slice(0, 10).map((p) => <View key={p.id} style={{ flexDirection: 'row', gap: space[3] }}><Text variant="footnote" color="muted" style={{ width: 84 }}>{p.paidOn}</Text><Text variant="subhead" style={{ flex: 1 }}>{le(p.amount)} · {payMethods.find((m) => m.value === p.method)?.label}</Text><Text variant="footnote" color="muted">{p.receiptNo}</Text></View>)}
                </Section>
              ) : null}
            </>
          )}
        </>
      ) : null}
    </Screen>
  )
}

function PayForm({ invoice, onDone, onCancel }: { invoice: Invoice; onDone: (m: string, bad?: boolean) => void; onCancel: () => void }) {
  const { container } = useApp()
  const [amount, setAmount] = useState(String(invoice.balance))
  const [method, setMethod] = useState<PayMethod>('cash')
  const [ref, setRef] = useState('')
  const [busy, setBusy] = useState(false)
  const n = parseLeones(amount)
  const bad = n === null ? 'Enter the amount in whole leones.' : n > invoice.balance ? `That is more than the ${le(invoice.balance)} owed.` : null
  const go = async () => {
    if (n === null || bad || busy) return
    setBusy(true)
    try { const r = await container.school.recordPayment(invoice.id, { amount: n, method, reference: ref.trim() || null }); onDone(`Recorded ${le(n)}. Receipt ${r.receiptNo}.`) } catch (e) { onDone(said(e), true) } finally { setBusy(false) }
  }
  return (
    <Card style={{ gap: space[3] }}>
      <Text variant="headline">Payment for {invoice.description}</Text>
      <Field label="Amount in leones" value={amount} onChangeText={setAmount} keyboardType="number-pad" />
      {bad ? <Text variant="footnote" color="berry">{bad}</Text> : null}
      <Segmented options={payMethods.map((m) => ({ value: m.value, label: m.label }))} value={method} onChange={setMethod} />
      <Field label="Reference" value={ref} onChangeText={setRef} placeholder="Reference, for example the mobile money code" maxLength={60} />
      <Button label={n && !bad ? `Record ${le(n)}` : 'Record payment'} icon="check" loading={busy} disabled={!!bad} onPress={() => void go()} />
      <Button label="Cancel" variant="plain" onPress={onCancel} />
    </Card>
  )
}

function ChargeForm({ kids, onDone, onCancel }: { kids: Family['children']; onDone: (m: string, bad?: boolean) => void; onCancel: () => void }) {
  const { container } = useApp()
  const [childId, setChildId] = useState(kids[0]?.id ?? '')
  const [what, setWhat] = useState('')
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const n = parseLeones(amount)
  const go = async () => {
    if (n === null || what.trim().length < 3 || !childId || busy) return
    setBusy(true)
    try { await container.school.addCharge(childId, { description: what.trim(), amount: n, dueOn: isoDay(new Date(Date.now() + 14 * 864e5)) }); onDone(`Charge of ${le(n)} added, due in two weeks.`) } catch (e) { onDone(said(e), true) } finally { setBusy(false) }
  }
  return (
    <Card style={{ gap: space[3] }}>
      <Text variant="headline">Add a charge</Text>
      {kids.length > 1 ? <Segmented options={kids.map((k) => ({ value: k.id, label: k.firstName }))} value={childId} onChange={setChildId} /> : null}
      <Field label="What is it for" value={what} onChangeText={setWhat} placeholder="What is it for? (Trip, uniform…)" maxLength={200} />
      <Field label="Amount in leones" value={amount} onChangeText={setAmount} keyboardType="number-pad" placeholder="Amount in leones" />
      <Button label="Add charge" icon="plus" loading={busy} disabled={n === null || what.trim().length < 3} onPress={() => void go()} />
      <Button label="Cancel" variant="plain" onPress={onCancel} />
    </Card>
  )
}
