import { ApiClient } from './ApiClient'

export type AlertItem = { id: string; childId: string; kind: 'pickup' | 'report'; title: string; body: string; at: Date; photoUrl: string | null }
type Row = { id: string; childId: string; kind: 'pickup' | 'report'; title: string; body: string; at: string; photoUrl: string | null }
type Store = { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void> }
const SEEN = 'alerts.seenAt'

/** What the nursery told this parent: a child was collected, the end-of-day summary. "Unread" is anything newer than the last time the list was opened on this phone. */
export class HttpAlerts {
  constructor(private readonly api: ApiClient, private readonly store: Store) {}
  async list(): Promise<ReadonlyArray<AlertItem>> {
    const { alerts } = await this.api.call<{ alerts: Row[] }>('GET', '/alerts')
    return alerts.map((a) => ({ ...a, at: new Date(a.at), photoUrl: a.photoUrl ? this.api.base + a.photoUrl : null })) // photo links are signed by the server for ten minutes
  }
  async unread(): Promise<number> {
    const [list, seen] = await Promise.all([this.list(), this.store.getItem(SEEN)])
    return list.filter((a) => a.at.getTime() > Number(seen ?? 0)).length
  }
  async markSeen(): Promise<void> { await this.store.setItem(SEEN, String(Date.now())) }
  async seenAt(): Promise<number> { return Number((await this.store.getItem(SEEN)) ?? 0) }
}

export class NoAlerts {
  async list(): Promise<ReadonlyArray<AlertItem>> { return [] }
  async unread() { return 0 }
  async markSeen() {}
  async seenAt() { return 0 }
}
