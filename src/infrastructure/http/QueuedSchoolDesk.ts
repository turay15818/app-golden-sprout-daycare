import { overlay, type OfflineWork, type QueuedAction, type QueueStore } from '../../domain/school/OfflineQueue'
import type { Reason, Roster, SchoolDesk } from '../../domain/school/School'
import { ApiError, type ApiClient } from './ApiClient'
import { HttpSchoolDesk } from './HttpSchoolDesk'

const offline = (e: unknown) => e instanceof ApiError && e.status === 0
const stopped = (e: unknown) => offline(e) || (e instanceof ApiError && e.status === 401) // no signal, or signed out: keep the work for later
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

/**
 * The school desk, with the register working at the door when the phone has no signal. Sign-ins, absences and "sign everyone in" are saved on the
 * phone and sent in order when the signal returns, each with the moment it was done (the server stamps that time, not the time it arrived).
 * Everything else still needs a connection: releasing a child, messages, money and photos are never saved for later.
 */
export class QueuedSchoolDesk extends HttpSchoolDesk implements SchoolDesk, OfflineWork {
  private items: QueuedAction[] | null = null
  private flushing: Promise<void> | null = null
  private notes: string[] = []
  private seen = new Map<string, Roster>()
  private listeners = new Set<() => void>()

  constructor(api: ApiClient, private readonly store: QueueStore, private readonly who: () => Promise<string | null>, private readonly now: () => Date = () => new Date()) { super(api) }

  waiting() { return this.items?.length ?? 0 }
  problems() { return this.notes }
  clearProblems() { this.notes = []; this.tell() }
  subscribe(l: () => void) { this.listeners.add(l); return () => { this.listeners.delete(l) } }
  private tell() { this.listeners.forEach((l) => l()) }

  private async list() { return (this.items ??= [...(await this.store.load())]) }
  private async persist() { await this.store.save(this.items ?? []); this.tell() }

  private async keep(label: string, rest: Omit<QueuedAction, 'id' | 'userId' | 'at' | 'label'> & Record<string, unknown>) {
    const userId = await this.who()
    if (!userId) throw new ApiError(401, 'NO_SESSION', 'Please sign in.')
    const items = await this.list()
    items.push({ id: uid(), userId, at: this.now().toISOString(), label, ...rest } as QueuedAction)
    await this.persist()
  }

  override async mark(childId: string, b: { status: 'present' | 'absent' | 'expected'; at?: string; reason?: Reason }) {
    await this.flush()
    try { await super.mark(childId, b) } catch (e) {
      if (!offline(e)) throw e
      await this.keep(this.nameOf(childId), { kind: 'mark', childId, status: b.status, ...(b.reason ? { reason: b.reason } : {}) })
    }
  }

  override async signInMany(childIds: ReadonlyArray<string>, at?: string) {
    await this.flush()
    try { return await super.signInMany(childIds, at) } catch (e) {
      if (!offline(e)) throw e
      await this.keep(childIds.length === 1 ? this.nameOf(childIds[0]) : `${childIds.length} children`, { kind: 'signInMany', childIds: [...childIds] })
      return childIds.length
    }
  }

  override async roster(roomId?: string): Promise<Roster> {
    await this.flush()
    const mine = async () => { const me = await this.who(); return (await this.list()).filter((a) => a.userId === me) }
    try {
      const fresh = await super.roster(roomId)
      this.seen.set(roomId ?? '', fresh)
      return overlay(fresh, await mine())
    } catch (e) {
      const last = this.seen.get(roomId ?? '')
      if (offline(e) && last) return overlay(last, await mine())
      throw e
    }
  }

  /** Send what is waiting, oldest first, for whoever is signed in. Stops quietly when there is still no signal. */
  flush(): Promise<void> { return (this.flushing ??= this.run().finally(() => { this.flushing = null })) }

  private async run() {
    const me = await this.who()
    if (!me) return
    for (const a of [...(await this.list())]) {
      if (a.userId !== me) continue
      try {
        if (a.kind === 'mark') await super.mark(a.childId, { status: a.status, reason: a.reason, capturedAt: a.at })
        else await super.signInMany(a.childIds, undefined, a.at)
      } catch (e) {
        if (stopped(e)) return
        this.notes.push(`${a.label}’s change was not applied: ${(e as Error).message.replace(/\.$/, '')}.`)
      }
      this.items = (this.items ?? []).filter((x) => x.id !== a.id)
      await this.persist()
    }
  }

  private nameOf(childId: string) {
    for (const r of this.seen.values()) { const k = r.children.find((x) => x.id === childId); if (k) return k.firstName }
    return 'A child'
  }
}
