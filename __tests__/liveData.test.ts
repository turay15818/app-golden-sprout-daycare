import { HttpBillingRepository } from '../src/infrastructure/http/HttpBillingRepository'
import { HttpDailySheetRepository } from '../src/infrastructure/http/HttpDailySheetRepository'
import { GetBillingSummary, GetToday } from '../src/application/useCases'
import { ApiError, type ApiClient } from '../src/infrastructure/http/ApiClient'
import type { ChildId, InvoiceId } from '../src/domain/shared/Ids'

const kid = 'c1' as ChildId
const fake = (routes: Record<string, unknown>) => ({ call: jest.fn(async (_m: string, path: string) => { const k = Object.keys(routes).find((r) => path.includes(r)); if (!k) throw new Error(`no route ${path}`); const v = routes[k]; if (v instanceof Error) throw v; return v }) }) as unknown as ApiClient
const day = new Date('2026-11-11T10:00:00Z')
const clock = { now: () => day }

describe('Today from the API', () => {
  const api = fake({
    '/sheets': { sheets: [{ day: '2026-11-11', mood: 'upset', note: 'Missed mummy', sentAt: '12:30', entries: [
      { kind: 'meal', at: '08:30', detail: 'Porridge', amount: 3 },
      { kind: 'nap', at: '12:00', detail: '', amount: 45 },
      { kind: 'medicine', at: '10:00', detail: 'Paracetamol', amount: null },
      { kind: 'toilet', at: '11:00', detail: 'soiled', amount: null },
      { kind: 'mystery', at: '11:30', detail: '', amount: null },
    ] }] },
    '/attendance': { rows: [{ day: '2026-11-11', status: 'present', in: '07:45', out: null, collectedBy: null }] },
  })
  it('builds the day from register and sheet, in time order, without inventing consent', async () => {
    const v = await new GetToday(new HttpDailySheetRepository(api), clock).execute(kid)
    expect(v.sheet?.entries.map((e) => e.kind)).toEqual(['arrival', 'feed', 'note', 'nappy', 'nap'])
    expect(v.mood).toBe('unsettled')
    expect(v.status).toBe('in')
    const med = v.sheet!.entries.find((e) => e.kind === 'note' && /Medicine/.test(e.text))
    expect(med).toBeTruthy()
    const nap = v.sheet!.entries.find((e) => e.kind === 'nap')
    expect(nap && nap.kind === 'nap' && nap.endedAt!.getTime() - nap.at.getTime()).toBe(45 * 60000)
  })
  it('is empty when there is neither a sheet nor a check-in', async () => {
    const empty = fake({ '/sheets': { sheets: [] }, '/attendance': { rows: [] } })
    expect((await new GetToday(new HttpDailySheetRepository(empty), clock).execute(kid)).status).toBe('not_arrived')
  })
  it('shows departure and goes to "left" once collected', async () => {
    const left = fake({ '/sheets': { sheets: [] }, '/attendance': { rows: [{ day: '2026-11-11', status: 'present', in: '07:45', out: '15:40', collectedBy: 'Aminata' }] } })
    expect((await new GetToday(new HttpDailySheetRepository(left), clock).execute(kid)).status).toBe('left')
  })
})

describe('Fees from the API', () => {
  const ledger = { invoices: [
    { id: 'i1', number: 'INV-0007', period: '2026-11-01', description: 'Full-time', amount: 1000, discount: 100, dueOn: '2026-11-11', paid: 400 },
    { id: 'i0', number: 'INV-0006', period: '2026-10-01', description: '', amount: 1000, discount: 0, dueOn: '2026-10-11', paid: 1000 },
  ], payments: [{ receiptNo: 'R-12', invoiceId: 'i0', amount: 1000, method: 'mobile_money', paidOn: '2026-10-09', reference: null }] }
  it('totals, balance, "due today" and receipts', async () => {
    const s = await new GetBillingSummary(new HttpBillingRepository(fake({ '/invoices': ledger })), clock).execute(kid)
    expect(s.due.amount).toBe(500)
    expect(s.current?.period).toBe('November 2026')
    expect(s.nextDueInDays).toBe(0)
    expect(s.overdue).toBe(false)
    expect(s.receipts[0]).toMatchObject({ id: 'R-12', reference: 'R-12', method: 'mobile_money' })
  })
  it('passes the server\'s refusal for a non-billing contact through', async () => {
    const no = fake({ '/invoices': new ApiError(403, 'NOT_BILLING_CONTACT', 'Fees are shown to the billing contact for this child.') })
    await expect(new HttpBillingRepository(no).invoices(kid)).rejects.toMatchObject({ status: 403 })
  })
  it('tells the parent how to pay, quoting the invoice number, and never claims a charge started', async () => {
    const repo = new HttpBillingRepository(fake({ '/invoices': ledger }))
    await repo.invoices(kid)
    const r = await repo.initiatePayment('i1' as InvoiceId)
    expect(r.reference).toBe('INV-0007')
    expect(r.instructions).toMatch(/INV-0007/)
  })
})

import { HttpCalendarRepository } from '../src/infrastructure/http/HttpCalendarRepository'
import { HttpNurseryRepository } from '../src/infrastructure/http/HttpNurseryRepository'
import { NoAbsenceNotices, NoHealth, NoMessages, NoPhotos, NotAvailableYet } from '../src/infrastructure/http/NotAvailable'
import { SubmitAbsenceNotice } from '../src/application/useCases'

describe('Calendar, nursery and the parts without a server yet', () => {
  it('shows closures and events as information only', async () => {
    const api = fake({ '/calendar': { items: [{ id: 'closure:1:2026-12-25', date: '2026-12-25', title: 'Christmas', kind: 'closure', note: '' }, { id: 'event:2', date: '2026-12-01', title: 'Sports day', kind: 'event', note: 'Bring a hat' }] } })
    const list = await new HttpCalendarRepository(api).list(kid, new Date('2026-11-01'), new Date('2026-12-31'))
    expect(list.map((e) => [e.kind, e.needsReply])).toEqual([['closure', false], ['activity', false]])
    await expect(new HttpCalendarRepository(api).respond('e', kid, 'going')).rejects.toBeInstanceOf(NotAvailableYet)
  })
  it('loads the nursery once and retries after a failure', async () => {
    let fail = true
    const api = { call: jest.fn(async () => { if (fail) { fail = false; throw new Error('offline') } return { name: 'Golden Sprout', tagline: 't', address: 'Freetown', phone: '', email: '' } }) } as unknown as ApiClient
    const repo = new HttpNurseryRepository(api)
    await expect(repo.profile()).rejects.toThrow()
    expect((await repo.profile()).name).toBe('Golden Sprout')
    await repo.profile()
    expect((api.call as jest.Mock).mock.calls.length).toBe(2)
  })
  it('shows nothing, never invented data, and refuses to save', async () => {
    expect(await new NoPhotos().listForChild()).toEqual([])
    expect(await new NoMessages().listThreads()).toEqual([])
    expect(await new NoHealth().incidents()).toEqual([])
    const r = await new SubmitAbsenceNotice(new NoAbsenceNotices(), { now: () => new Date('2026-11-11T09:00:00Z') }).execute({ childId: kid, from: new Date('2026-11-12'), to: new Date('2026-11-12'), reason: 'sick' })
    expect(r.ok).toBe(false)
  })
})
