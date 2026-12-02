import type { Nursery } from '../nursery/Nursery'
import type { InvoiceLine, PaymentMethod } from './Billing'
import type { Money } from './Money'

// Everything a printed receipt shows, assembled by a use case so the printer adapter only formats.
export type ReceiptDocument = Readonly<{
  number: string
  issuedAt: Date
  nursery: Nursery
  payerName: string
  childName: string
  period: string
  lines: ReadonlyArray<InvoiceLine>
  invoiceTotal: Money
  amount: Money
  method: PaymentMethod
  reference: string
  balanceAfter: Money
  amountInWords: string
}>

export type PrintOutcome = 'shared' | 'cancelled' | 'unavailable'

export interface ReceiptPrinter {
  print(doc: ReceiptDocument): Promise<PrintOutcome>
}
