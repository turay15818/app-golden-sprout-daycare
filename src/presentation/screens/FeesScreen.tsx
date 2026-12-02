import React from 'react'
import { View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { formatMoney } from '../../domain/billing/Money'
import { methodLabel } from '../../domain/billing/Billing'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { ChildSwitcher } from '../components/ChildSwitcher'
import { relativeDay } from '../format/format'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Icon } from '../ui/Icon'
import { Pressable } from 'react-native'
import { Rings } from '../ui/Rings'
import { Screen, Section } from '../ui/Screen'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

export function FeesScreen() {
  const { c, scheme } = useTheme()
  const { container, child } = useApp()
  const navigation = useNavigation()
  const now = container.clock.now()
  const state = useAsync(() => (child ? container.getBilling.execute(child.id) : Promise.resolve(null)), [container, child?.id])
  const b = state.data
  const bg = scheme === 'dark' ? c.surface2 : c.brand
  const fg = scheme === 'dark' ? c.ink : c.onBrand
  const sub = scheme === 'dark' ? c.muted : 'rgba(255,255,255,0.78)'

  return (
    <Screen tab title="Fees" eyebrow="Invoices and receipts" refreshing={state.refreshing} onRefresh={state.refresh}>
      <ChildSwitcher />
      {state.loading && !b ? <Loading label="Loading fees" /> : null}
      {state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : null}
      {b ? (
        <>
          <View accessible accessibilityLabel={b.due.amount > 0 ? `Balance due ${formatMoney(b.due)}` : 'Nothing to pay'} style={{ backgroundColor: bg, borderRadius: radius.lg, padding: space[5], gap: space[4], overflow: 'hidden', borderWidth: scheme === 'dark' ? 1 : 0, borderColor: c.line }}>
            <Rings width={420} height={240} cx={330} cy={240} scale={0.5} />
            <View style={{ gap: space[1] }}>
              <Text variant="footnote" style={{ color: sub }}>{b.due.amount > 0 ? 'Balance due' : 'You are all paid up'}</Text>
              <Text variant="number" style={{ color: fg, fontSize: 40, lineHeight: 46 }} lines={1}>{formatMoney(b.due)}</Text>
              {b.current && b.nextDueInDays !== null ? (
                <Text variant="subhead" style={{ color: sub }}>
                  {b.overdue ? `${b.current.period} · overdue by ${Math.abs(b.nextDueInDays)} days` : b.nextDueInDays === 0 ? `${b.current.period} · due today` : `${b.current.period} · due in ${b.nextDueInDays} days`}
                </Text>
              ) : null}
            </View>
            {b.due.amount > 0 && b.current ? <Button label="Pay now" variant="sun" icon="banknote" onPress={() => navigation.navigate('Pay', { invoiceId: b.current!.id })} accessibilityHint="Choose Orange Money, Afrimoney, bank or cash" /> : null}
          </View>

          <Section title="Invoices">
            {b.invoices.length === 0 ? <Card><Empty icon="receipt-text" title="No invoices yet" body="Your monthly invoice will appear here." /></Card> : (
              <Card padded={false}>
                {b.invoices.map((inv, i) => {
                  const paid = inv.balance.amount === 0
                  const part = !paid && inv.paid.amount > 0
                  const late = !paid && inv.dueAt < now
                  return (
                    <View key={inv.id} accessible accessibilityLabel={`${inv.period}, ${formatMoney(inv.total)}, ${paid ? 'paid' : late ? 'overdue' : part ? 'part paid' : 'due'}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderBottomWidth: i === b.invoices.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text variant="headline">{inv.period}</Text>
                        <Text variant="footnote" color="muted">Due {relativeDay(inv.dueAt, now)}</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 4 }}>
                        <Text variant="headline" style={{ fontVariant: ['tabular-nums'] }}>{formatMoney(inv.total)}</Text>
                        <Chip tone={paid ? 'leaf' : late ? 'berry' : part ? 'sun' : 'brand'} label={paid ? 'Paid' : late ? 'Overdue' : part ? 'Part paid' : 'Due'} />
                      </View>
                    </View>
                  )
                })}
              </Card>
            )}
          </Section>

          <Section title="Receipts">
            {b.receipts.length === 0 ? <Text variant="subhead" color="muted">Receipts appear here once the nursery confirms a payment. Tap one to print or save it as a PDF.</Text> : (
              <Card padded={false}>
                {b.receipts.map((r, i) => (
                  <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={`Receipt ${formatMoney(r.amount)} by ${methodLabel[r.method]}, ${relativeDay(r.at, now)}. Open to print`} onPress={() => navigation.navigate('Receipt', { receiptId: r.id })}
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], backgroundColor: pressed ? c.surface2 : 'transparent', borderBottomWidth: i === b.receipts.length - 1 ? 0 : 1, borderBottomColor: c.line })}>
                    <Icon name="receipt-text" size={22} color="leaf" />
                    <View style={{ flex: 1 }}>
                      <Text variant="body">{formatMoney(r.amount)}</Text>
                      <Text variant="footnote" color="muted">{methodLabel[r.method]} · {relativeDay(r.at, now)}</Text>
                    </View>
                    <Icon name="printer" size={18} color="muted" />
                    <Icon name="chevron-right" size={20} color="faint" />
                  </Pressable>
                ))}
              </Card>
            )}
          </Section>
        </>
      ) : null}
    </Screen>
  )
}
