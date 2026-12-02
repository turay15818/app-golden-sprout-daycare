import React, { useState } from 'react'
import { View } from 'react-native'
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native'
import type { RootParams } from '../../app/routes'
import { methodLabel } from '../../domain/billing/Billing'
import { formatMoney } from '../../domain/billing/Money'
import type { PrintOutcome, ReceiptDocument } from '../../domain/billing/ReceiptDocument'
import { fonts, radius, shadow, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { Screen } from '../ui/Screen'
import { ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

// A receipt is paper: it stays white with dark ink in both themes, exactly as it will print.
const INK = '#17131D'
const SOFT = '#635B6E'
const LINE = '#E2EBEA'
const TEAL = '#0F6E73'
const LEAF = '#2F8A5B'

export function ReceiptScreen() {
  const navigation = useNavigation()
  const { params } = useRoute<RouteProp<RootParams, 'Receipt'>>()
  const { container, child, session } = useApp()
  const state = useAsync(async () => {
    if (!child || !session) return null
    return container.buildReceipt.execute(params.receiptId, child.id, session.guardian.name)
  }, [container, child?.id, params.receiptId])
  const [printing, setPrinting] = useState(false)
  const [outcome, setOutcome] = useState<PrintOutcome | null>(null)

  const doc: ReceiptDocument | null = state.data && state.data.ok ? state.data.value : null
  const print = async () => {
    if (!doc) return
    setPrinting(true); setOutcome(null)
    setOutcome(await container.printReceipt.execute(doc))
    setPrinting(false)
  }

  return (
    <Screen onBack={() => navigation.goBack()} closeInstead title="Receipt" gap={space[5]}>
      {state.loading ? <Loading label="Preparing receipt" /> : null}
      {state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : null}
      {state.data && !state.data.ok ? <ErrorState message={state.data.error.message} onRetry={state.reload} /> : null}
      {doc ? (
        <>
          <View accessible accessibilityLabel={`Receipt ${doc.number}. ${formatMoney(doc.amount)} paid by ${methodLabel[doc.method]}. Balance remaining ${formatMoney(doc.balanceAfter)}.`} style={[{ backgroundColor: '#FFFFFF', borderRadius: radius.md, overflow: 'hidden' }, shadow.float]}>
            <View style={{ backgroundColor: TEAL, padding: space[5], flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <View style={{ flex: 1 }}>
                <Text variant="title3" style={{ color: '#fff', fontFamily: fonts.displayBold }}>{doc.nursery.name}</Text>
                <Text variant="caption" style={{ color: 'rgba(255,255,255,0.8)' }}>{doc.nursery.address}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text variant="caption" style={{ color: 'rgba(255,255,255,0.8)', letterSpacing: 1.4 }}>OFFICIAL RECEIPT</Text>
                <Text variant="headline" style={{ color: '#fff' }}>{doc.number}</Text>
              </View>
            </View>

            <View style={{ padding: space[5], gap: space[4] }}>
              <View style={{ flexDirection: 'row', gap: space[4] }}>
                <Field label="Received from" value={doc.payerName} />
                <Field label="Date" value={doc.issuedAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} />
              </View>
              <View style={{ flexDirection: 'row', gap: space[4] }}>
                <Field label="For child" value={doc.childName} />
                <Field label="Fees for" value={doc.period} />
              </View>
              <View style={{ flexDirection: 'row', gap: space[4] }}>
                <Field label="Paid by" value={methodLabel[doc.method]} />
                <Field label="Reference" value={doc.reference} />
              </View>

              <View style={{ borderTopWidth: 2, borderTopColor: INK, marginTop: space[1] }}>
                {doc.lines.map((l) => (
                  <View key={l.description} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: LINE }}>
                    <Text variant="subhead" style={{ color: INK, flex: 1 }}>{l.description}</Text>
                    <Text variant="subhead" style={{ color: INK, fontVariant: ['tabular-nums'] }}>{formatMoney(l.amount)}</Text>
                  </View>
                ))}
                <Total label="Invoice total" value={formatMoney(doc.invoiceTotal)} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: space[3], marginTop: space[2], backgroundColor: '#E0F3E8', borderRadius: radius.sm }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="circle-check" size={18} color={LEAF} /><Text variant="subhead" weight="700" style={{ color: '#1C5E3C' }}>Paid</Text></View>
                  <Text variant="title3" style={{ color: '#1C5E3C', fontFamily: fonts.displayBold }}>{formatMoney(doc.amount)}</Text>
                </View>
                <Total label="Balance remaining" value={formatMoney(doc.balanceAfter)} />
              </View>

              <View style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: '#9B94A5', borderRadius: radius.sm, padding: space[3] }}>
                <Text variant="caption" style={{ color: SOFT, letterSpacing: 1.2, textTransform: 'uppercase' }}>Amount in words</Text>
                <Text variant="subhead" weight="600" style={{ color: INK }}>{doc.amountInWords}</Text>
              </View>
              <Text variant="caption" align="center" style={{ color: SOFT }}>{doc.nursery.tagline}. Thank you. Keep this receipt for your records.</Text>
            </View>
          </View>

          <View style={{ gap: space[2] }}>
            <Button label="Print or save as PDF" icon="printer" loading={printing} onPress={() => void print()} />
            {outcome === 'unavailable' ? <Text variant="footnote" color="berry" align="center">Sharing is not available on this device right now.</Text> : null}
            {outcome === 'shared' ? <Text variant="footnote" color="leaf" align="center">Done. Your receipt is ready.</Text> : null}
          </View>
        </>
      ) : null}
    </Screen>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text variant="caption" style={{ color: SOFT, letterSpacing: 1.2, textTransform: 'uppercase' }}>{label}</Text>
      <Text variant="subhead" weight="600" style={{ color: INK }}>{value}</Text>
    </View>
  )
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }}>
      <Text variant="subhead" style={{ color: SOFT }}>{label}</Text>
      <Text variant="subhead" weight="600" style={{ color: INK, fontVariant: ['tabular-nums'] }}>{value}</Text>
    </View>
  )
}
