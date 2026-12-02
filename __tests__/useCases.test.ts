import { leone, add, formatMoney } from '../src/domain/billing/Money'
import { GetBillingSummary, SendMessage, SignIn, SubmitAbsenceNotice } from '../src/application/useCases'
import { InMemoryAbsenceNoticeRepository, InMemoryBiometricLock, InMemoryBillingRepository, InMemoryIdentityRepository, InMemoryMessageRepository } from '../src/infrastructure/inMemory/repositories'
import { aminataId, threads } from '../src/infrastructure/inMemory/seed'

const clock = { now: () => new Date('2026-10-28T10:00:00Z') }

describe('Money', () => {
  it('adds in whole leones and formats with grouping', () => {
    expect(add(leone(1500), leone(250)).amount).toBe(1750)
    expect(formatMoney(leone(1234567))).toBe('Le 1,234,567')
  })
})

describe('SignIn', () => {
  const signIn = new SignIn(new InMemoryIdentityRepository(), new InMemoryBiometricLock())
  it('rejects something that is not an email', async () => { expect((await signIn.signIn('fatmata', 'demo-password-1')).ok).toBe(false) })
  it('rejects an empty password', async () => { expect((await signIn.signIn('f@x.sl', '')).ok).toBe(false) })
  it('accepts the demo password', async () => { expect((await signIn.signIn('f@x.sl', 'demo-password-1')).ok).toBe(true) })
  it('rejects a wrong password', async () => { expect((await signIn.signIn('f@x.sl', 'nope-nope-nope')).ok).toBe(false) })
  it('checks the invite code, the password rules and the confirmation before asking the server', async () => {
    expect((await signIn.setPassword('f@x.sl', 'ABC', 'a long passphrase', 'a long passphrase')).ok).toBe(false)
    expect((await signIn.setPassword('f@x.sl', 'K7QM-3XPD', 'short', 'short')).ok).toBe(false)
    expect((await signIn.setPassword('fatmata@x.sl', 'K7QM-3XPD', 'fatmata-is-me', 'fatmata-is-me')).ok).toBe(false)
    expect((await signIn.setPassword('f@x.sl', 'K7QM-3XPD', 'a long passphrase', 'a different one')).ok).toBe(false)
    expect((await signIn.setPassword('f@x.sl', 'K7QM-3XPD', 'a long passphrase', 'a long passphrase')).ok).toBe(true)
  })
})

describe('SendMessage', () => {
  const send = new SendMessage(new InMemoryMessageRepository())
  it('refuses empty and over-long messages', async () => {
    expect((await send.execute(threads[0].id, '   ')).ok).toBe(false)
    expect((await send.execute(threads[0].id, 'x'.repeat(1001))).ok).toBe(false)
  })
  it('sends a trimmed message', async () => {
    const r = await send.execute(threads[0].id, '  hello  ')
    expect(r.ok && r.value.text).toBe('hello')
  })
})

describe('GetBillingSummary', () => {
  it('reports the balance as the sum of open invoice balances', async () => {
    const s = await new GetBillingSummary(new InMemoryBillingRepository(), clock).execute(aminataId)
    const expected = s.invoices.reduce((t, i) => t + i.balance.amount, 0)
    expect(s.due.amount).toBe(expected)
  })
})

describe('SubmitAbsenceNotice', () => {
  const submit = new SubmitAbsenceNotice(new InMemoryAbsenceNoticeRepository(), clock)
  const day = (d: string) => new Date(d)
  it('rejects an end date before the start', async () => {
    expect((await submit.execute({ childId: aminataId, from: day('2026-10-30'), to: day('2026-10-29'), reason: 'illness' })).ok).toBe(false)
  })
  it('rejects an absence wholly in the past', async () => {
    expect((await submit.execute({ childId: aminataId, from: day('2026-10-20'), to: day('2026-10-21'), reason: 'illness' })).ok).toBe(false)
  })
  it('accepts today', async () => {
    expect((await submit.execute({ childId: aminataId, from: day('2026-10-28'), to: day('2026-10-28'), reason: 'family' })).ok).toBe(true)
  })
})
