import { methodLabel } from '../../domain/billing/Billing'
import { formatMoney } from '../../domain/billing/Money'
import type { ReceiptDocument } from '../../domain/billing/ReceiptDocument'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)
const date = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

// A4 receipt. Plain HTML/CSS so the OS print engine can render it to paper or PDF.
export function receiptHtml(r: ReceiptDocument): string {
  const rows = r.lines.map((l) => `<tr><td>${esc(l.description)}</td><td class="n">${esc(formatMoney(l.amount))}</td></tr>`).join('')
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  @page{size:A4;margin:0}
  *{box-sizing:border-box}
  body{margin:0;font-family:-apple-system,Helvetica,Arial,sans-serif;color:#17131D;font-size:13px}
  .page{padding:48px 56px;min-height:1100px;position:relative}
  .band{background:#0F6E73;color:#fff;padding:28px 56px;display:flex;justify-content:space-between;align-items:flex-end}
  .band h1{margin:0;font-family:Georgia,serif;font-size:28px;letter-spacing:-.3px}
  .band p{margin:4px 0 0;opacity:.85;font-size:12px}
  .tag{font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:.8}
  .no{font-size:22px;font-weight:700;margin-top:2px}
  .grid{display:flex;gap:32px;margin:28px 0}
  .grid div{flex:1}
  .lbl{font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:#635B6E;margin-bottom:4px}
  .val{font-size:14px;font-weight:600}
  table{width:100%;border-collapse:collapse;margin-top:8px}
  th{font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:#635B6E;text-align:left;padding:10px 0;border-bottom:2px solid #17131D}
  td{padding:12px 0;border-bottom:1px solid #E2EBEA}
  .n{text-align:right;font-variant-numeric:tabular-nums}
  th.n{text-align:right}
  .sum{margin-left:auto;width:55%;margin-top:18px}
  .sum div{display:flex;justify-content:space-between;padding:6px 0}
  .paid{background:#E0F3E8;border-radius:10px;padding:14px 16px!important;margin-top:8px;font-weight:700;font-size:16px;color:#1C5E3C}
  .words{margin-top:26px;padding:14px 16px;border:1px dashed #9B94A5;border-radius:10px}
  .stamp{position:absolute;right:64px;top:420px;transform:rotate(-12deg);border:4px solid #2F8A5B;color:#2F8A5B;font-weight:800;font-size:34px;letter-spacing:4px;padding:6px 18px;border-radius:12px;opacity:.28}
  .foot{position:absolute;left:56px;right:56px;bottom:40px;display:flex;justify-content:space-between;color:#635B6E;font-size:11px}
  .sig{margin-top:56px;width:220px;border-top:1px solid #17131D;padding-top:6px;font-size:11px;color:#635B6E}
  </style></head><body>
  <div class="band"><div><h1>${esc(r.nursery.name)}</h1><p>${esc(r.nursery.address)}${r.nursery.phone ? ` · ${esc(r.nursery.phone)}` : ''}${r.nursery.email ? ` · ${esc(r.nursery.email)}` : ''}</p></div>
  <div style="text-align:right"><div class="tag">Official receipt</div><div class="no">${esc(r.number)}</div></div></div>
  <div class="page">
  <div class="stamp">PAID</div>
  <div class="grid">
    <div><div class="lbl">Received from</div><div class="val">${esc(r.payerName)}</div></div>
    <div><div class="lbl">For child</div><div class="val">${esc(r.childName)}</div></div>
    <div><div class="lbl">Date</div><div class="val">${esc(date(r.issuedAt))}</div></div>
  </div>
  <div class="grid">
    <div><div class="lbl">Fees for</div><div class="val">${esc(r.period)}</div></div>
    <div><div class="lbl">Payment method</div><div class="val">${esc(methodLabel[r.method])}</div></div>
    <div><div class="lbl">Reference</div><div class="val">${esc(r.reference)}</div></div>
  </div>
  <table><thead><tr><th>Invoice item</th><th class="n">Amount</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="sum">
    <div><span>Invoice total</span><span class="n">${esc(formatMoney(r.invoiceTotal))}</span></div>
    <div class="paid"><span>Paid with this receipt</span><span>${esc(formatMoney(r.amount))}</span></div>
    <div><span>Balance remaining</span><span class="n">${esc(formatMoney(r.balanceAfter))}</span></div>
  </div>
  <div class="words"><div class="lbl">Amount in words</div><div class="val">${esc(r.amountInWords)}</div></div>
  <div class="sig">Received by, ${esc(r.nursery.name)}</div>
  <div class="foot"><span>${esc(r.nursery.tagline)}</span><span>Thank you. Please keep this receipt for your records.</span></div>
  </div></body></html>`
}
