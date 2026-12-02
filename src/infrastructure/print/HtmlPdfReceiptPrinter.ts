import { Platform, Share } from 'react-native'
import type { PrintOutcome, ReceiptDocument, ReceiptPrinter } from '../../domain/billing/ReceiptDocument'
import { formatMoney } from '../../domain/billing/Money'
import { receiptHtml } from './receiptHtml'

type HtmlToPdf = { convert(o: { html: string; fileName: string; directory?: string }): Promise<{ filePath?: string }> }

// Renders the receipt to a PDF, then opens the system share sheet (which includes Print, Save to Files, WhatsApp, Mail).
// react-native-html-to-pdf is loaded lazily so a missing native module degrades to a text receipt instead of a crash.
export class HtmlPdfReceiptPrinter implements ReceiptPrinter {
  async print(doc: ReceiptDocument): Promise<PrintOutcome> {
    const pdf = await this.render(doc)
    try {
      if (pdf && Platform.OS === 'ios') {
        const r = await Share.share({ url: `file://${pdf}`, title: `Receipt ${doc.number}` })
        return r.action === Share.dismissedAction ? 'cancelled' : 'shared'
      }
      const text = `${doc.nursery.name} · Receipt ${doc.number}\n${doc.childName} · ${doc.period}\nPaid ${formatMoney(doc.amount)} (${doc.reference})\nBalance ${formatMoney(doc.balanceAfter)}`
      const r = await Share.share({ message: text, title: `Receipt ${doc.number}` })
      return r.action === Share.dismissedAction ? 'cancelled' : 'shared'
    } catch {
      return 'unavailable'
    }
  }

  private async render(doc: ReceiptDocument): Promise<string | null> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require('react-native-html-to-pdf') as { default?: HtmlToPdf } & HtmlToPdf
      const lib: HtmlToPdf = mod.default ?? mod
      const file = await lib.convert({ html: receiptHtml(doc), fileName: `Receipt-${doc.number}`, directory: 'Documents' })
      return file.filePath ?? null
    } catch {
      return null
    }
  }
}
