import { leone } from '../../domain/billing/Money'
import type { BillingRepository, Invoice, PaymentMethod, Receipt } from '../../domain/billing/Billing'
import type { ChildId, InvoiceId, ReceiptId } from '../../domain/shared/Ids'
import { ApiClient } from './ApiClient'

type Inv = { id: string; number: string; period: string; description: string; amount: number; discount: number; dueOn: string; paid: number }
type Pay = { receiptNo: string; invoiceId: string; amount: number; method: string; paidOn: string; reference: string | null }
type Ledger = { invoices: Inv[]; payments: Pay[] }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const label = (ymd: string) => `${MONTHS[Number(ymd.slice(5, 7)) - 1]} ${ymd.slice(0, 4)}`
const methods = new Set(['cash', 'mobile_money', 'bank', 'card'])

/**
 * The fees a parent sees: invoices and payments the nursery has recorded. Only the billing contact gets them (the server says 403 otherwise).
 * shortcut: paying inside the app is not connected to a payment provider yet. "Pay" tells the parent how to pay the nursery and quote the
 * invoice number; the receipt appears here once the nursery records the payment. Connect a provider before adding a real in-app charge.
 */
export class HttpBillingRepository implements BillingRepository {
  private numbers = new Map<string, string>()
  constructor(private readonly api: ApiClient) {}

  private ledger(childId: ChildId) { return this.api.call<Ledger>('GET', `/children/${childId}/invoices`) }

  async invoices(childId: ChildId): Promise<ReadonlyArray<Invoice>> {
    const l = await this.ledger(childId)
    return l.invoices.map((i) => {
      this.numbers.set(i.id, i.number)
      const lines = [{ description: i.description || `Fees for ${label(i.period)}`, amount: leone(i.amount) }]
      if (i.discount > 0) lines.push({ description: 'Discount', amount: leone(-i.discount) })
      return { id: i.id as InvoiceId, childId, period: label(i.period), issuedAt: new Date(`${i.period}T00:00:00Z`), dueAt: new Date(`${i.dueOn}T23:59:59Z`), lines, paid: leone(i.paid) }
    })
  }

  async receipts(childId: ChildId): Promise<ReadonlyArray<Receipt>> {
    const l = await this.ledger(childId)
    return l.payments.map((p) => ({ id: p.receiptNo as ReceiptId, invoiceId: p.invoiceId as InvoiceId, at: new Date(`${p.paidOn}T12:00:00Z`), amount: leone(p.amount), method: (methods.has(p.method) ? p.method : 'cash') as PaymentMethod, reference: p.reference || p.receiptNo }))
  }

  async initiatePayment(invoiceId: InvoiceId) {
    const reference = this.numbers.get(invoiceId) ?? 'your invoice number'
    return { reference, instructions: `Pay the nursery by bank transfer, mobile money or cash at the office, and quote ${reference}. Your receipt appears here once the nursery records the payment.` }
  }
}
