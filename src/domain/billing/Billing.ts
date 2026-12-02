import type { ChildId, InvoiceId, ReceiptId } from '../shared/Ids'
import { add, leone, subtract, type Money } from './Money'

export type InvoiceLine = Readonly<{ description: string; amount: Money }>

export type Invoice = Readonly<{
  id: InvoiceId
  childId: ChildId
  period: string // "November 2026"
  issuedAt: Date
  dueAt: Date
  lines: ReadonlyArray<InvoiceLine>
  paid: Money
}>

export type PaymentMethod = 'orange_money' | 'afrimoney' | 'bank' | 'cash' | 'mobile_money' | 'card'

export type Receipt = Readonly<{
  id: ReceiptId
  invoiceId: InvoiceId
  at: Date
  amount: Money
  method: PaymentMethod
  reference: string
}>

export const invoiceTotal = (i: Invoice): Money => i.lines.reduce((t, l) => add(t, l.amount), leone(0))
export const invoiceBalance = (i: Invoice): Money => subtract(invoiceTotal(i), i.paid)
export const isOverdue = (i: Invoice, now: Date) => invoiceBalance(i).amount > 0 && i.dueAt < now
// Whole calendar days (UTC), so a bill due any time today reads "due today", not "due in 1 day".
export const daysUntilDue = (i: Invoice, now: Date) => Math.floor(i.dueAt.getTime() / 86_400_000) - Math.floor(now.getTime() / 86_400_000)

export const methodLabel: Record<PaymentMethod, string> = {
  orange_money: 'Orange Money',
  afrimoney: 'Afrimoney',
  bank: 'Bank transfer',
  cash: 'Cash at the office',
  mobile_money: 'Mobile money',
  card: 'Card',
}

export interface BillingRepository {
  invoices(childId: ChildId): Promise<ReadonlyArray<Invoice>>
  receipts(childId: ChildId): Promise<ReadonlyArray<Receipt>>
  // Starts a mobile-money payment. Success is confirmed by the provider callback, never by the app.
  initiatePayment(invoiceId: InvoiceId, amount: Money, method: PaymentMethod): Promise<{ reference: string; instructions: string }>
}
