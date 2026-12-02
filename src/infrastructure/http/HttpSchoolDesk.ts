import type { PhotoFile, PhotoSource, GuardianOf, InboxRow, InboxThread, ChildFile, ChildRow, CodeHit, Dashboard, Family, FamilyRow, PayMethod, PickupBoard, ReleaseBy, EntryKind, IncidentKind, Mood, Reason, Room, Roster, SchoolDesk, SheetKid } from '../../domain/school/School'
import type { ApiClient } from './ApiClient'

/** The school's own API, reached through the staff door. The server decides what each role and room may see or change. */
export class HttpSchoolDesk implements SchoolDesk {
  constructor(private readonly api: ApiClient) {}
  private get = <T>(path: string) => this.api.call<T>('GET', `/ops${path}`)
  private send = <T = unknown>(method: string, path: string, body?: unknown) => this.api.call<T>(method, `/ops${path}`, body)

  dashboard() { return this.get<Dashboard>('/dashboard') }
  rooms() { return this.get<{ rooms: Room[]; restricted: boolean }>('/rooms') }
  roster(roomId?: string) { return this.get<Roster>(`/roster${roomId ? `?roomId=${roomId}` : ''}`) }
  async mark(childId: string, b: { status: 'present' | 'absent' | 'expected'; at?: string; capturedAt?: string; reason?: Reason }) { await this.send('PUT', `/attendance/${childId}`, b) }
  async signInMany(childIds: ReadonlyArray<string>, at?: string, capturedAt?: string) { return (await this.send<{ done: number }>('POST', '/attendance/bulk', { childIds, at, capturedAt })).done }

  sheets(roomId?: string) { return this.get<{ day: string; children: SheetKid[] }>(`/sheets${roomId ? `?roomId=${roomId}` : ''}`) }
  addEntries(b: { childIds: ReadonlyArray<string>; kind: EntryKind; at?: string; detail?: string; amount?: number | null }) { return this.send<{ added: number; skipped: number }>('POST', '/sheets/entries', b) }
  async removeEntry(id: string) { await this.send('DELETE', `/sheets/entries/${id}`) }
  async saveSheet(childId: string, b: { mood?: Mood | null; note?: string | null }) { await this.send('PUT', `/sheets/${childId}`, b) }
  sendSheets(childIds: ReadonlyArray<string>) { return this.send<{ sent: number; skipped: number }>('POST', '/sheets/send', { childIds }) }
  pickup() { return this.get<PickupBoard>('/pickup') }
  lookupCode(code: string) { return this.send<CodeHit>('POST', '/pickup/lookup', { code }) }
  lookupPass(payload: string) { return this.send<CodeHit>('POST', '/pickup/lookup', { payload }) }
  async uploadPhoto(childId: string, file: PhotoFile) {
    const form = new FormData()
    form.append('file', file as unknown as Blob) // React Native reads {uri, type, name} as a file
    const made = await this.send<{ id: string }>('POST', `/children/${childId}/photos`, form)
    await this.send('PUT', `/children/${childId}/photos/${made.id}/primary`)
  }
  photoSource(childId: string, photoId: string): Promise<PhotoSource | null> { return this.api.imageSource(`/ops/children/${childId}/photos/${photoId}/thumb`) }
  cardSource(side: 'front' | 'back'): Promise<PhotoSource | null> { return this.api.imageSource(`/ops/cards/mine/${side}`) }
  async release(childIds: ReadonlyArray<string>, by: ReleaseBy) { return (await this.send<{ released: number }>('POST', '/pickup/release', { childIds, ...by })).released }
  async children(q?: string) { return (await this.get<{ children: ChildRow[] }>(`/children${q ? `?q=${encodeURIComponent(q)}` : ''}`)).children }
  childFile(id: string) { return this.get<ChildFile>(`/children/${id}`) }
  async families(q = '') { return (await this.get<{ families: FamilyRow[] }>(`/families?q=${encodeURIComponent(q)}`)).families }
  family(id: string) { return this.get<Family>(`/families/${id}`) }
  recordPayment(invoiceId: string, b: { amount: number; method: PayMethod; reference?: string | null; note?: string | null }) { return this.send<{ id: string; receiptNo: string }>('POST', `/invoices/${invoiceId}/payments`, b) }
  async addCharge(childId: string, b: { description: string; amount: number; dueOn: string }) { await this.send('POST', `/children/${childId}/invoices`, b) }
  inbox() { return this.get<InboxRow[]>('/inbox') }
  inboxThread(id: string) { return this.get<InboxThread>(`/inbox/${id}`) }
  async reply(id: string, text: string) { await this.send('POST', `/inbox/${id}/reply`, { text }) }
  async unread() { return (await this.get<{ unread: number }>('/inbox/unread')).unread }
  async messagingPolicy() { return (await this.get<{ staffMayMessageParents: boolean }>('/messages/policy')).staffMayMessageParents }
  async setMessagingPolicy(on: boolean) { return (await this.send<{ staffMayMessageParents: boolean }>('PUT', '/messages/policy', { staffMayMessageParents: on })).staffMayMessageParents }
  async guardiansOf(childId: string) { return (await this.get<{ guardians: GuardianOf[] }>(`/children/${childId}/guardians`)).guardians }
  async startConversation(b: { childId: string; personId: string; subject: string; text: string }) { return (await this.send<{ id: string }>('POST', '/conversations', b)).id }
  async reportIncident(b: { childId: string; kind: IncidentKind; what: string; actionTaken: string; parentTold: boolean }) { await this.send('POST', '/health/incidents', b) }
}
