// Use cases: the only way presentation talks to the domain. Each takes repositories by interface.
import type { ChildRepository } from '../domain/child/ChildRepository'
import type { Child } from '../domain/child/Child'
import type { CollectorRepository, Collector } from '../domain/child/Collector'
import type { DailySheetRepository } from '../domain/dailySheet/DailySheetRepository'
import { currentNap, hasArrived, hasLeft, latestMood, napMinutes, type DailySheet, type Mood } from '../domain/dailySheet/DailySheet'
import type { AbsenceNoticeRepository, AbsenceNotice, AbsenceReason } from '../domain/dailySheet/AbsenceNotice'
import type { PhotoRepository, Photo } from '../domain/media/Photo'
import type { MessageRepository, Message, Thread } from '../domain/messaging/Messaging'
import type { BillingRepository, Invoice, PaymentMethod, Receipt } from '../domain/billing/Billing'
import { daysUntilDue, invoiceBalance, invoiceTotal, isOverdue } from '../domain/billing/Billing'
import { add, leone, type Money } from '../domain/billing/Money'
import { looksLikeEmail, passwordProblem, type BiometricKind, type BiometricLock, type IdentityRepository, type Session } from '../domain/identity/Session'
import type { Clock } from '../domain/shared/Clock'
import type { ChildId, GuardianId, InvoiceId, ThreadId } from '../domain/shared/Ids'
import { domainError, fail, ok, type Result } from '../domain/shared/Result'
import { fullName } from '../domain/child/Child'
import type { CalendarRepository, EventForChild, RsvpAnswer } from '../domain/calendar/CalendarEvent'
import { developmentAreas, type DevelopmentArea, type DevelopmentRepository, type Milestone, type WeeklyNote } from '../domain/development/Development'
import type { NurseryRepository } from '../domain/nursery/Nursery'
import type { PickupPass, PickupRepository } from '../domain/pickup/PickupPass'
import type { PrintOutcome, ReceiptDocument, ReceiptPrinter } from '../domain/billing/ReceiptDocument'
import type { ReceiptId } from '../domain/shared/Ids'
import { amountInWords } from '../domain/billing/Words'

export type TodayView = Readonly<{
  sheet: DailySheet | null
  status: 'not_arrived' | 'in' | 'napping' | 'left'
  mood: Mood | null
  nap: { startedAt: Date; minutes: number; expectedMinutes: number } | null
}>

export class GetToday {
  constructor(private sheets: DailySheetRepository, private clock: Clock) {}
  async execute(childId: ChildId): Promise<TodayView> {
    const now = this.clock.now()
    const sheet = await this.sheets.forDate(childId, now)
    if (!sheet) return { sheet: null, status: 'not_arrived', mood: null, nap: null }
    const nap = currentNap(sheet)
    const status = hasLeft(sheet) ? 'left' : nap ? 'napping' : hasArrived(sheet) ? 'in' : 'not_arrived'
    return {
      sheet,
      status,
      mood: latestMood(sheet),
      nap: nap ? { startedAt: nap.at, minutes: napMinutes(nap, now), expectedMinutes: 90 } : null,
    }
  }
}

export class ListChildren {
  constructor(private children: ChildRepository) {}
  execute(guardianId: GuardianId): Promise<ReadonlyArray<Child>> { return this.children.listForGuardian(guardianId) }
}

export class ListPhotos {
  constructor(private photos: PhotoRepository) {}
  execute(childId: ChildId): Promise<ReadonlyArray<Photo>> { return this.photos.listForChild(childId) }
}

export class ListThreads {
  constructor(private messages: MessageRepository) {}
  execute(childId: ChildId): Promise<ReadonlyArray<Thread>> { return this.messages.listThreads(childId) }
}

export class ReadThread {
  constructor(private messages: MessageRepository) {}
  async execute(threadId: ThreadId): Promise<ReadonlyArray<Message>> {
    const list = await this.messages.messages(threadId)
    await this.messages.markRead(threadId)
    return list
  }
}

export class SendMessage {
  constructor(private messages: MessageRepository) {}
  async execute(threadId: ThreadId, text: string): Promise<Result<Message>> {
    const trimmed = text.trim()
    if (!trimmed) return fail(domainError('empty', 'Write something first.'))
    if (trimmed.length > 1000) return fail(domainError('too_long', 'Keep it under 1,000 characters.'))
    return ok(await this.messages.send(threadId, trimmed))
  }
}

export type BillingSummary = Readonly<{
  due: Money
  overdue: boolean
  nextDueInDays: number | null
  current: Invoice | null
  invoices: ReadonlyArray<Invoice & { total: Money; balance: Money }>
  receipts: ReadonlyArray<Receipt>
}>

export class GetBillingSummary {
  constructor(private billing: BillingRepository, private clock: Clock) {}
  async execute(childId: ChildId): Promise<BillingSummary> {
    const now = this.clock.now()
    const [invoices, receipts] = await Promise.all([this.billing.invoices(childId), this.billing.receipts(childId)])
    const enriched = invoices.map((i) => ({ ...i, total: invoiceTotal(i), balance: invoiceBalance(i) }))
    const open = enriched.filter((i) => i.balance.amount > 0).sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime())
    const due = open.reduce((t, i) => add(t, i.balance), leone(0))
    const current = open[0] ?? null
    return {
      due,
      overdue: open.some((i) => isOverdue(i, now)),
      nextDueInDays: current ? daysUntilDue(current, now) : null,
      current,
      invoices: enriched,
      receipts: [...receipts].sort((a, b) => b.at.getTime() - a.at.getTime()),
    }
  }
}

export class PayInvoice {
  constructor(private billing: BillingRepository) {}
  async execute(invoiceId: InvoiceId, amount: Money, method: PaymentMethod): Promise<Result<{ reference: string; instructions: string }>> {
    if (amount.amount <= 0) return fail(domainError('amount', 'Enter an amount above zero.'))
    return ok(await this.billing.initiatePayment(invoiceId, amount, method))
  }
}

export class SubmitAbsenceNotice {
  constructor(private notices: AbsenceNoticeRepository, private clock: Clock) {}
  async execute(input: { childId: ChildId; from: Date; to: Date; reason: AbsenceReason; note?: string }): Promise<Result<AbsenceNotice>> {
    if (input.to < input.from) return fail(domainError('range', 'The end date is before the start date.'))
    const today = new Date(this.clock.now().toDateString())
    if (input.to < today) return fail(domainError('past', 'That absence is already in the past.'))
    try { return ok(await this.notices.submit(input)) } catch (e) { return fail(domainError('unavailable', e instanceof Error ? e.message : 'We could not send this. Try again.')) }
  }
}

export class ListCollectors {
  constructor(private collectors: CollectorRepository) {}
  execute(childId: ChildId): Promise<ReadonlyArray<Collector>> { return this.collectors.listForChild(childId) }
}

export class SignIn {
  constructor(private identity: IdentityRepository, private lock: BiometricLock) {}
  async signIn(email: string, password: string): Promise<Result<Session>> {
    if (!looksLikeEmail(email)) return fail(domainError('email', 'Enter the email address the nursery has for you.'))
    if (!password) return fail(domainError('password', 'Enter your password.'))
    return this.identity.signIn(email.trim().toLowerCase(), password)
  }
  async setPassword(email: string, code: string, password: string, again: string): Promise<Result<true>> {
    if (!looksLikeEmail(email)) return fail(domainError('email', 'Enter the email address the invite was sent to.'))
    if (code.replace(/[^A-Za-z0-9]/g, '').length !== 8) return fail(domainError('code', 'The code has 8 letters and numbers.'))
    const problem = passwordProblem(password, email)
    if (problem) return fail(domainError('weak', problem))
    if (password !== again) return fail(domainError('mismatch', 'The two passwords are not the same.'))
    return this.identity.setPassword(email.trim().toLowerCase(), code, password)
  }
  async forgot(email: string): Promise<Result<true>> {
    if (!looksLikeEmail(email)) return fail(domainError('email', 'Enter the email address the nursery has for you.'))
    return this.identity.forgotPassword(email.trim().toLowerCase())
  }
  restore() { return this.identity.restore() }
  signOut() { return this.identity.signOut() }
  /** Asked once, right after the first sign-in on a phone. */
  async offerBiometric(): Promise<BiometricKind> { return (await this.lock.shouldOffer()) ? this.lock.kind() : 'none' }
}

/** Security settings: who is signed in where, the password, and the Face ID / fingerprint lock. */
export class Account {
  constructor(private identity: IdentityRepository, private lock: BiometricLock) {}
  devices() { return this.identity.devices() }
  endDevice(id: string) { return this.identity.endDevice(id) }
  async changePassword(email: string, current: string, next: string, again: string): Promise<Result<true>> {
    if (!current) return fail(domainError('password', 'Enter your current password.'))
    const problem = passwordProblem(next, email)
    if (problem) return fail(domainError('weak', problem))
    if (next !== again) return fail(domainError('mismatch', 'The two passwords are not the same.'))
    return this.identity.changePassword(current, next)
  }
  biometric() { return Promise.all([this.lock.kind(), this.lock.isOn()]).then(([kind, on]) => ({ kind, on })) }
  skipBiometric() { return this.lock.markOffered() }
  setBiometric(on: boolean) { return on ? this.lock.turnOn() : this.lock.turnOff().then(() => true) }
}

export class ListEvents {
  constructor(private calendar: CalendarRepository) {}
  execute(childId: ChildId, from: Date, to: Date) { return this.calendar.list(childId, from, to) }
}

export class RespondToEvent {
  constructor(private calendar: CalendarRepository) {}
  async execute(event: EventForChild, childId: ChildId, answer: RsvpAnswer): Promise<Result<true>> {
    if (!event.needsReply) return fail(domainError('no_reply', 'This event does not need a reply.'))
    await this.calendar.respond(event.id, childId, answer)
    return ok(true)
  }
}

export type StoryView = Readonly<{
  milestones: ReadonlyArray<Milestone>
  note: WeeklyNote | null
  areas: ReadonlyArray<{ area: DevelopmentArea; achieved: number; target: number }>
  thisMonth: number
  firsts: number
}>

export class GetStory {
  constructor(private dev: DevelopmentRepository, private clock: Clock) {}
  async execute(childId: ChildId): Promise<StoryView> {
    const [milestones, note, targets] = await Promise.all([this.dev.milestones(childId), this.dev.weeklyNote(childId), this.dev.termTargets(childId)])
    const now = this.clock.now()
    const monthAgo = now.getTime() - 30 * 86_400_000
    return {
      milestones, note,
      areas: developmentAreas.map((area) => ({ area, achieved: milestones.filter((m) => m.area === area).length, target: targets[area] })),
      thisMonth: milestones.filter((m) => m.achievedAt.getTime() >= monthAgo).length,
      firsts: milestones.filter((m) => m.firstTime).length,
    }
  }
}

export class GetPickupPass {
  constructor(private pickup: PickupRepository) {}
  execute(childId: ChildId, guardianId: GuardianId): Promise<PickupPass> { return this.pickup.issue(childId, guardianId) }
}

export class BuildReceipt {
  constructor(private billing: BillingRepository, private nursery: NurseryRepository, private children: ChildRepository) {}
  async execute(receiptId: ReceiptId, childId: ChildId, payerName: string): Promise<Result<ReceiptDocument>> {
    const [invoices, receipts, child, nursery] = await Promise.all([this.billing.invoices(childId), this.billing.receipts(childId), this.children.byId(childId), this.nursery.profile()])
    const receipt = receipts.find((r) => r.id === receiptId)
    if (!receipt) return fail(domainError('missing', 'We could not find that receipt.'))
    const invoice = invoices.find((i) => i.id === receipt.invoiceId)
    if (!invoice || !child) return fail(domainError('missing', 'We could not find that receipt.'))
    const total = invoiceTotal(invoice)
    const paidByThen = receipts.filter((r) => r.invoiceId === invoice.id && r.at <= receipt.at).reduce((t, r) => add(t, r.amount), leone(0))
    return ok({
      number: receipt.id, issuedAt: receipt.at, nursery, payerName, childName: fullName(child), period: invoice.period, lines: invoice.lines,
      invoiceTotal: total, amount: receipt.amount, method: receipt.method, reference: receipt.reference,
      balanceAfter: leone(Math.max(0, total.amount - paidByThen.amount)), amountInWords: amountInWords(receipt.amount),
    })
  }
}

export class PrintReceipt {
  constructor(private printer: ReceiptPrinter) {}
  execute(doc: ReceiptDocument): Promise<PrintOutcome> { return this.printer.print(doc) }
}

export class StartThread {
  constructor(private messages: MessageRepository) {}
  async execute(childId: ChildId, subject: string, text: string): Promise<Result<ThreadId>> {
    const s = subject.trim(), t = text.trim()
    if (!s) return fail(domainError('subject', 'Give your message a short title.'))
    if (s.length > 120) return fail(domainError('subject_long', 'Keep the title under 120 characters.'))
    if (!t) return fail(domainError('empty', 'Write something first.'))
    if (t.length > 1000) return fail(domainError('too_long', 'Keep it under 1,000 characters.'))
    return ok(await this.messages.start(childId, s, t))
  }
}
