import type { ChildRepository } from '../../domain/child/ChildRepository'
import type { Child } from '../../domain/child/Child'
import type { Collector, CollectorRepository } from '../../domain/child/Collector'
import type { DailySheetRepository } from '../../domain/dailySheet/DailySheetRepository'
import type { DailySheet } from '../../domain/dailySheet/DailySheet'
import type { AbsenceNotice, AbsenceNoticeRepository } from '../../domain/dailySheet/AbsenceNotice'
import type { Photo, PhotoRepository } from '../../domain/media/Photo'
import type { Message, MessageRepository, Thread } from '../../domain/messaging/Messaging'
import type { BillingRepository, Invoice, PaymentMethod, Receipt } from '../../domain/billing/Billing'
import { methodLabel } from '../../domain/billing/Billing'
import { formatMoney, type Money } from '../../domain/billing/Money'
import type { BiometricKind, BiometricLock, DeviceSession, IdentityRepository, Session } from '../../domain/identity/Session'
import { domainError, fail, ok, type Result } from '../../domain/shared/Result'
import { asId, type ChildId, type GuardianId, type InvoiceId, type MessageId, type ThreadId } from '../../domain/shared/Ids'
import type { CalendarRepository, EventForChild, RsvpAnswer } from '../../domain/calendar/CalendarEvent'
import { developmentAreas, type DevelopmentRepository, type Milestone } from '../../domain/development/Development'
import type { NurseryRepository } from '../../domain/nursery/Nursery'
import type { PickupPass, PickupRepository } from '../../domain/pickup/PickupPass'
import * as seed from './seed'

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export class InMemoryChildRepository implements ChildRepository {
  async listForGuardian(_g: GuardianId): Promise<ReadonlyArray<Child>> { await wait(120); return seed.children }
  async byId(id: ChildId) { return seed.children.find((c) => c.id === id) ?? null }
}

export class InMemoryDailySheetRepository implements DailySheetRepository {
  async forDate(childId: ChildId, _date: Date): Promise<DailySheet | null> { await wait(160); return seed.sheets[childId] ?? null }
  async recentDates(_childId: ChildId, limit: number) { return Array.from({ length: limit }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return d }) }
}

export class InMemoryAbsenceNoticeRepository implements AbsenceNoticeRepository {
  private list: AbsenceNotice[] = []
  async submit(n: Omit<AbsenceNotice, 'id' | 'status'>) { await wait(400); const notice: AbsenceNotice = { ...n, id: `abs-${this.list.length + 1}`, status: 'sent' }; this.list.unshift(notice); return notice }
  async listForChild(childId: ChildId) { return this.list.filter((n) => n.childId === childId) }
}

export class InMemoryPhotoRepository implements PhotoRepository {
  async listForChild(childId: ChildId): Promise<ReadonlyArray<Photo>> { await wait(200); return seed.photos.filter((p) => p.children.includes(childId)) }
}

export class InMemoryMessageRepository implements MessageRepository {
  private threads = [...seed.threads]
  private byThread: Record<string, Message[]> = Object.fromEntries(Object.entries(seed.messages).map(([k, v]) => [k, [...v]]))
  async listThreads(childId: ChildId): Promise<ReadonlyArray<Thread>> { await wait(120); return this.threads.filter((t) => t.childId === childId) }
  async messages(threadId: ThreadId) { await wait(100); return this.byThread[threadId] ?? [] }
  async send(threadId: ThreadId, text: string) {
    await wait(300)
    const m: Message = { id: asId<MessageId>(`m-${Date.now()}`), threadId, at: new Date(), from: 'guardian', authorName: 'You', text, readAt: new Date() }
    this.byThread[threadId] = [...(this.byThread[threadId] ?? []), m]
    this.threads = this.threads.map((t) => (t.id === threadId ? { ...t, lastMessage: m } : t))
    return m
  }
  async markRead(threadId: ThreadId) { this.threads = this.threads.map((t) => (t.id === threadId ? { ...t, unread: 0 } : t)) }
  async start(childId: ChildId, subject: string, text: string) {
    await wait(300)
    const id = asId<ThreadId>(`t-${Date.now()}`)
    const m: Message = { id: asId<MessageId>(`m-${Date.now()}`), threadId: id, at: new Date(), from: 'guardian', authorName: 'You', text, readAt: new Date() }
    this.byThread[id] = [m]
    this.threads = [{ id, childId, recipient: { kind: 'office', name: 'The nursery' }, subject, lastMessage: m, unread: 0 }, ...this.threads]
    return id
  }
}

export class InMemoryBillingRepository implements BillingRepository {
  async invoices(childId: ChildId): Promise<ReadonlyArray<Invoice>> { await wait(140); return seed.invoices.filter((i) => i.childId === childId) }
  async receipts(childId: ChildId): Promise<ReadonlyArray<Receipt>> {
    const ids = new Set(seed.invoices.filter((i) => i.childId === childId).map((i) => i.id))
    return seed.receipts.filter((r) => ids.has(r.invoiceId))
  }
  async initiatePayment(invoiceId: InvoiceId, amount: Money, method: PaymentMethod) {
    await wait(500)
    const reference = `${invoiceId.slice(-4).toUpperCase()}-${Date.now().toString().slice(-5)}`
    // Demo text only. Real steps (USSD prompt, bank details) will come from the payment provider and the nursery.
    const instructions = method === 'cash'
      ? `Bring ${formatMoney(amount)} to the office and quote ${reference}.`
      : `Demo: a ${methodLabel[method]} request for ${formatMoney(amount)} would be sent now. Quote ${reference} if asked.`
    return { reference, instructions }
  }
}

export class InMemoryCollectorRepository implements CollectorRepository {
  private list = [...seed.collectors]
  async listForChild(childId: ChildId) { return this.list.filter((c) => c.childId === childId) }
  async add(c: Omit<Collector, 'id'>) { const col: Collector = { ...c, id: `col-${this.list.length + 1}` }; this.list.push(col); return col }
}

/** Demo sign-in for design work and tests: any email, password "demo-password-1". No server, nothing stored. */
export class InMemoryIdentityRepository implements IdentityRepository {
  private session: Session | null = null
  async signIn(email: string, password: string): Promise<Result<Session>> {
    await wait(500)
    if (password !== 'demo-password-1') return fail(domainError('invalid_credentials', 'Email or password is not right.'))
    this.session = { guardian: { id: seed.guardianId, name: 'Fatmata Kamara', phone: '+23279000000', email }, issuedAt: new Date(), audience: 'parent', role: null }
    return ok(this.session)
  }
  async setPassword(): Promise<Result<true>> { await wait(400); return ok(true) }
  async forgotPassword(): Promise<Result<true>> { await wait(400); return ok(true) }
  async restore() { return this.session }
  async signOut() { this.session = null }
  async devices(): Promise<ReadonlyArray<DeviceSession>> { return [{ id: 'this', device: 'This phone', lastUsedAt: new Date(), current: true }, { id: 'other', device: 'iPhone or iPad', lastUsedAt: new Date(Date.now() - 86_400_000), current: false }] }
  async endDevice(): Promise<Result<true>> { return ok(true) }
  async changePassword(): Promise<Result<true>> { await wait(300); return ok(true) }
}
export class InMemoryBiometricLock implements BiometricLock {
  private on = false
  async kind(): Promise<BiometricKind> { return 'face' }
  async isOn() { return this.on }
  async shouldOffer() { return false }
  async markOffered() {}
  async turnOn() { this.on = true; return true }
  async turnOff() { this.on = false }
}

export class InMemoryCalendarRepository implements CalendarRepository {
  private answers = new Map<string, RsvpAnswer>()
  async list(childId: ChildId, from: Date, to: Date): Promise<ReadonlyArray<EventForChild>> {
    await wait(140)
    return seed.events
      .filter((e) => e.end >= from && e.start <= to)
      .map((e) => ({ ...e, answer: this.answers.get(`${e.id}:${childId}`) ?? null }))
      .sort((a, b) => a.start.getTime() - b.start.getTime())
  }
  async respond(eventId: string, childId: ChildId, answer: RsvpAnswer) { await wait(250); this.answers.set(`${eventId}:${childId}`, answer) }
}

export class InMemoryDevelopmentRepository implements DevelopmentRepository {
  async milestones(childId: ChildId): Promise<ReadonlyArray<Milestone>> { await wait(150); return seed.milestones.filter((m) => m.childId === childId).sort((a, b) => b.achievedAt.getTime() - a.achievedAt.getTime()) }
  async weeklyNote(childId: ChildId) { return seed.weeklyNotes[childId] ?? null }
  async termTargets(_childId: ChildId) { return Object.fromEntries(developmentAreas.map((a) => [a, 3])) as Record<(typeof developmentAreas)[number], number> }
}

export class InMemoryNurseryRepository implements NurseryRepository {
  async profile() { return seed.nursery }
}

// Demo only: the real API signs the payload so staff can verify it offline-proof. Never trust this token for access.
export class InMemoryPickupRepository implements PickupRepository {
  async issue(childId: ChildId, guardianId: GuardianId): Promise<PickupPass> {
    await wait(200)
    const now = Date.now()
    const code = String(now % 1_000_000).padStart(6, '0')
    return { childId, shortCode: `${code.slice(0, 3)} ${code.slice(3)}`, expiresAt: new Date(now + 10 * 60_000), payload: `DEMO-PICKUP|${childId}|${guardianId}|${now}|${code}` }
  }
}

// ---- Care features ----------------------------------------------------------------------------------------------------
import type { HealthRepository } from '../../domain/health/Health'
import type { InsightsRepository } from '../../domain/insights/Insights'
import * as care from './careSeed'

export class InMemoryHealthRepository implements HealthRepository {
  private signed = new Map<string, { name: string; at: Date }>()
  private acked = new Map<string, Date>()
  async consents(childId: ChildId) {
    await wait(120)
    return care.consents.filter((c) => c.childId === childId).map((c) => { const s = this.signed.get(c.id); return s ? { ...c, signedBy: s.name, signedAt: s.at } : c })
  }
  async doses(childId: ChildId) { return care.doses.filter((d) => d.childId === childId) }
  async incidents(childId: ChildId) {
    await wait(120)
    return care.incidents.filter((i) => i.childId === childId).map((i) => { const a = this.acked.get(i.id); return a ? { ...i, acknowledgedAt: a } : i })
  }
  async immunisations(childId: ChildId) { return care.immunisations.filter((i) => i.childId === childId) }
  async todaysCheck(childId: ChildId) { return care.checks[childId] ?? null }
  async sign(_childId: ChildId, consentId: string, name: string, at: Date) { await wait(250); this.signed.set(consentId, { name, at }) }
  async acknowledge(_childId: ChildId, incidentId: string, at: Date) { await wait(250); this.acked.set(incidentId, at) }
}

export class InMemoryInsightsRepository implements InsightsRepository {
  async weekMenu(from: Date) { await wait(100); return care.weekMenu(from) }
  async routine(childId: ChildId, _days: number, until: Date) { await wait(140); return care.routine(childId, until) }
}
