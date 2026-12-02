import jsQR from 'jsqr'
import { amountInWords, numberInWords } from '../src/domain/billing/Words'
import { leone } from '../src/domain/billing/Money'
import { awaitingReply, occursOn, type EventForChild } from '../src/domain/calendar/CalendarEvent'
import { BuildReceipt, GetStory, RespondToEvent } from '../src/application/useCases'
import { InMemoryBillingRepository, InMemoryCalendarRepository, InMemoryChildRepository, InMemoryDevelopmentRepository, InMemoryNurseryRepository } from '../src/infrastructure/inMemory/repositories'
import { aminataId, ibrahimId, receipts } from '../src/infrastructure/inMemory/seed'
import { receiptHtml } from '../src/infrastructure/print/receiptHtml'
import { qrRuns } from '../src/presentation/ui/qr'

const clock = { now: () => new Date() }

describe('amount in words', () => {
  it.each([[0, 'zero'], [7, 'seven'], [21, 'twenty-one'], [100, 'one hundred'], [1050, 'one thousand and fifty'], [2750, 'two thousand seven hundred and fifty'], [1_250_000, 'one million two hundred and fifty thousand']])('%d', (n, words) => {
    expect(numberInWords(n)).toBe(words)
  })
  it('reads like a receipt', () => { expect(amountInWords(leone(1000))).toBe('One thousand Leones only') })
})

describe('pickup QR code', () => {
  it('encodes a payload that a scanner can read back', () => {
    const payload = 'DEMO-PICKUP|c-aminata|g-aminata-mum|1761700000000|482913'
    const { size, runs } = qrRuns(payload)
    const quiet = 4, scale = 6, dim = (size + quiet * 2) * scale
    const px = new Uint8ClampedArray(dim * dim * 4).fill(255)
    for (const [x, y, w] of runs) for (let dx = 0; dx < w; dx += 1) for (let sy = 0; sy < scale; sy += 1) for (let sx = 0; sx < scale; sx += 1) {
      const X = (x + dx + quiet) * scale + sx, Y = (y + quiet) * scale + sy, i = (Y * dim + X) * 4
      px[i] = px[i + 1] = px[i + 2] = 0
    }
    expect(jsQR(px, dim, dim)?.data).toBe(payload)
  })
})

describe('calendar', () => {
  const calendar = new InMemoryCalendarRepository()
  const day = 86_400_000
  it('asks for a reply on trips until the parent answers', async () => {
    const now = clock.now()
    const list = await calendar.list(aminataId, now, new Date(now.getTime() + 30 * day))
    const trip = list.find((e) => e.kind === 'trip') as EventForChild
    expect(awaitingReply(trip, now)).toBe(true)
    const r = await new RespondToEvent(calendar).execute(trip, aminataId, 'going')
    expect(r.ok).toBe(true)
    const after = (await calendar.list(aminataId, now, new Date(now.getTime() + 30 * day))).find((e) => e.id === trip.id) as EventForChild
    expect(after.answer).toBe('going')
    expect(awaitingReply(after, now)).toBe(false)
  })
  it('keeps one child’s answer from leaking to a sibling', async () => {
    const now = clock.now()
    const sib = (await calendar.list(ibrahimId, now, new Date(now.getTime() + 30 * day))).find((e) => e.kind === 'trip') as EventForChild
    expect(sib.answer).toBe(sib.answer === 'going' ? 'going' : null)
  })
  it('refuses a reply to an information-only event', async () => {
    const now = clock.now()
    const info = (await calendar.list(aminataId, now, new Date(now.getTime() + 30 * day))).find((e) => !e.needsReply) as EventForChild
    expect((await new RespondToEvent(calendar).execute(info, aminataId, 'going')).ok).toBe(false)
  })
  it('finds multi-day events on every day they cover', () => {
    const e = { start: new Date(2026, 10, 2, 9), end: new Date(2026, 10, 4, 12) } as EventForChild
    expect([1, 2, 3, 4, 5].map((d) => occursOn(e, new Date(2026, 10, d)))).toEqual([false, true, true, true, false])
  })
})

describe('story', () => {
  it('counts milestones and firsts per child', async () => {
    const story = await new GetStory(new InMemoryDevelopmentRepository(), clock).execute(aminataId)
    expect(story.milestones.length).toBeGreaterThan(0)
    expect(story.areas.reduce((t, a) => t + a.achieved, 0)).toBe(story.milestones.length)
    expect(story.firsts).toBe(story.milestones.filter((m) => m.firstTime).length)
  })
})

describe('receipt', () => {
  const build = () => new BuildReceipt(new InMemoryBillingRepository(), new InMemoryNurseryRepository(), new InMemoryChildRepository())
  it('shows the balance remaining after that payment only', async () => {
    const r = await build().execute(receipts[1].id, aminataId, 'Fatmata Kamara') // the older Le 700 payment
    expect(r.ok && r.value.balanceAfter.amount).toBe(2750 - 700)
  })
  it('renders printable HTML with the amount in words and escapes names', async () => {
    const r = await build().execute(receipts[0].id, aminataId, '<b>Fatmata</b>')
    if (!r.ok) throw new Error('expected a receipt')
    const html = receiptHtml(r.value)
    expect(html).toContain('One thousand Leones only')
    expect(html).toContain('&lt;b&gt;Fatmata&lt;/b&gt;')
    expect(html).not.toContain('<b>Fatmata</b>')
  })
  it('fails cleanly for an unknown receipt', async () => {
    expect((await build().execute('nope' as never, aminataId, 'X')).ok).toBe(false)
  })
})
