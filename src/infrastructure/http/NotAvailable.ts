import type { AbsenceNotice, AbsenceNoticeRepository } from '../../domain/dailySheet/AbsenceNotice'
import type { Collector, CollectorRepository } from '../../domain/child/Collector'
import type { DevelopmentRepository } from '../../domain/development/Development'
import { developmentAreas } from '../../domain/development/Development'
import type { HealthRepository } from '../../domain/health/Health'
import type { InsightsRepository } from '../../domain/insights/Insights'
import type { ThreadId } from '../../domain/shared/Ids'
import type { Message, MessageRepository, Thread } from '../../domain/messaging/Messaging'
import type { PhotoRepository } from '../../domain/media/Photo'
import type { PickupPass, PickupRepository } from '../../domain/pickup/PickupPass'

/**
 * Parts of the app the server cannot serve yet. They show nothing (never made-up data) and anything that would save something says so.
 * Each one is replaced by a real repository when its API exists; nothing else in the app changes.
 * `status` 501 makes the screens show this message instead of "check your connection".
 */
export class NotAvailableYet extends Error {
  readonly status = 501
  constructor(message = 'This is not available in the app yet.') { super(message) }
}
const no = (what: string) => new NotAvailableYet(`${what} is not available in the app yet.`)

export class NoPhotos implements PhotoRepository { async listForChild() { return [] } }
export class NoMessages implements MessageRepository {
  async listThreads(): Promise<ReadonlyArray<Thread>> { return [] }
  async messages(): Promise<ReadonlyArray<Message>> { return [] }
  async send(): Promise<Message> { throw no('Messaging') }
  async markRead() { /* nothing to mark */ }
  async start(): Promise<ThreadId> { throw no('Messaging') }
}
export class NoCollectors implements CollectorRepository {
  async listForChild(): Promise<ReadonlyArray<Collector>> { return [] }
  async add(): Promise<Collector> { throw no('Adding a collector') }
}
export class NoAbsenceNotices implements AbsenceNoticeRepository {
  async submit(): Promise<AbsenceNotice> { throw no('Telling the nursery about an absence') }
  async listForChild() { return [] }
}
export class NoPickupPass implements PickupRepository { async issue(): Promise<PickupPass> { throw no('The pickup pass') } }
export class NoDevelopment implements DevelopmentRepository {
  async milestones() { return [] }
  async weeklyNote() { return null }
  async termTargets() { return Object.fromEntries(developmentAreas.map((a) => [a, 0])) as Record<(typeof developmentAreas)[number], number> }
}
export class NoHealth implements HealthRepository {
  async consents() { return [] }
  async doses() { return [] }
  async incidents() { return [] }
  async immunisations() { return [] }
  async todaysCheck() { return null }
  async sign(): Promise<void> { throw no('Signing consent') }
  async acknowledge(): Promise<void> { throw no('Acknowledging an incident') }
}
export class NoInsights implements InsightsRepository {
  async weekMenu() { return [] }
  async routine() { return [] }
}
