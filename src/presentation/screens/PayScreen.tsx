import React, { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { methodLabel, type PaymentMethod } from '../../domain/billing/Billing'
import { formatMoney } from '../../domain/billing/Money'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Icon, type IconName } from '../ui/Icon'
import { Screen } from '../ui/Screen'
import { ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

const methods: ReadonlyArray<{ id: PaymentMethod; icon: IconName; hint: string }> = [
  { id: 'orange_money', icon: 'smartphone', hint: 'Approve on your phone' },
  { id: 'afrimoney', icon: 'smartphone', hint: 'Approve on your phone' },
  { id: 'bank', icon: 'landmark', hint: 'Transfer from your bank' },
  { id: 'cash', icon: 'banknote', hint: 'Pay at the office' },
]

export function PayScreen() {
  const { c } = useTheme()
  const navigation = useNavigation()
  const { container, child } = useApp()
  const state = useAsync(() => (child ? container.getBilling.execute(child.id) : Promise.resolve(null)), [container, child?.id])
  const [method, setMethod] = useState<PaymentMethod>('orange_money')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ reference: string; instructions: string } | null>(null)

  if (state.loading) return <Screen plain onBack={() => navigation.goBack()} closeInstead title="Pay fees"><Loading /></Screen>
  if (state.error || !state.data) return <Screen plain onBack={() => navigation.goBack()} closeInstead title="Pay fees"><ErrorState message={state.error ?? 'Nothing to pay.'} onRetry={state.reload} /></Screen>
  const b = state.data
  const invoice = b.current

  const pay = async () => {
    if (!invoice) return
    setBusy(true); setError(null)
    const r = await container.payInvoice.execute(invoice.id, b.due, method)
    setBusy(false)
    if (r.ok) setDone(r.value); else setError(r.error.message)
  }

  if (done) {
    return (
      <Screen onBack={() => navigation.goBack()} closeInstead title="Payment">
        <View style={{ alignItems: 'center', gap: space[3], paddingTop: space[6] }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.leafSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="hourglass" size={34} color="leaf" /></View>
          <Text variant="title2" align="center">Here is how to pay</Text>
          <Text variant="body" color="muted" align="center">{done.instructions}</Text>
          <Text variant="footnote" color="faint" align="center">Your receipt appears under Fees once the nursery confirms it. This screen does not mark the invoice paid.</Text>
        </View>
        <Button label="Done" onPress={() => navigation.goBack()} />
      </Screen>
    )
  }

  return (
    <Screen onBack={() => navigation.goBack()} closeInstead title="Pay fees">
      <Card tone="brandTint">
        <Text variant="footnote" color="muted">{invoice ? invoice.period : 'No open invoice'}</Text>
        <Text variant="number" lines={1}>{formatMoney(b.due)}</Text>
      </Card>
      <Text variant="title3" accessibilityRole="header">How would you like to pay?</Text>
      <View style={{ gap: space[2] }}>
        {methods.map((m) => {
          const on = m.id === method
          return (
            <Pressable key={m.id} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${methodLabel[m.id]}, ${m.hint}`} onPress={() => setMethod(m.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 64, padding: space[4], borderRadius: radius.md, backgroundColor: c.surface, borderWidth: 2, borderColor: on ? c.brand : c.line }}>
              <Icon name={m.icon} size={24} color={on ? 'brand' : 'muted'} />
              <View style={{ flex: 1 }}>
                <Text variant="headline">{methodLabel[m.id]}</Text>
                <Text variant="footnote" color="muted">{m.hint}</Text>
              </View>
              <Icon name={on ? 'circle-dot' : 'circle'} size={22} color={on ? 'brand' : 'faint'} />
            </Pressable>
          )
        })}
      </View>
      {error ? <Text variant="footnote" color="berry">{error}</Text> : null}
      <Button label={`Pay ${formatMoney(b.due)}`} loading={busy} disabled={!invoice} onPress={pay} />
      <Button label="Cancel" variant="plain" onPress={() => navigation.goBack()} />
    </Screen>
  )
}
