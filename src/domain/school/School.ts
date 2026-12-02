// What a staff member sees and does on the phone. Shapes mirror the staff portal, so both show the same school.
export type State = 'expected' | 'present' | 'out' | 'absent'
export type Reason = 'sick' | 'family' | 'travel' | 'other'
export type Mood = 'happy' | 'calm' | 'tired' | 'upset'
export type EntryKind = 'meal' | 'drink' | 'nap' | 'nappy' | 'toilet' | 'activity' | 'medicine' | 'outdoor' | 'note'

export type Kid = {
  id: string; name: string; firstName: string; lastName: string; dob: string; ageMonths: number; roomId: string; roomName: string
  state: State; in: string | null; out: string | null; absenceReason: Reason | null; collectedBy: string | null; collectedRelationship: string | null
  allergies: string[]; onMedicine: boolean; photoId: string | null
}
export type Room = { id: string; key: string; name: string; places: number; icon: string; agesLabel: string; ratioLabel: string; team: { id: string; name: string }[] }
export type RoomStat = { id: string; key: string; name: string; icon: string; places: number; ratioLabel: string; enrolled: number; arrived: number; inBuilding: number; collected: number; absent: number; notArrived: number; team: string[]; carers: number; perCarer: number | null; ratioMet: boolean | null }
export type Attention = { kind: 'consent' | 'medicine' | 'ratio' | 'unassigned' | 'sheets' | 'waitlist' | 'enquiry'; severity: 'high' | 'medium' | 'low'; text: string }
export type Dashboard = {
  day: string
  viewer: { role: 'owner' | 'manager' | 'frontdesk' | 'teacher'; name: string; restricted: boolean; noRoom: boolean; rooms: string[] }
  totals: { enrolled: number; arrived: number; inBuilding: number; collected: number; absent: number; notArrived: number }
  rooms: RoomStat[]
  feed: { at: string; kind: 'in' | 'out' | 'absent'; child: string; detail: string | null; actor: string | null }[]
  medicine: { childId: string; child: string; name: string; dose: string; schedule: string; consent: boolean; given: boolean }[]
  sheets: { needed: number; started: number; sent: number }
  attention: Attention[]
}
export type Roster = { day: string; children: Kid[] }
export type Entry = { id: string; kind: EntryKind; at: string; detail: string; amount: number | null }
export type SheetData = { mood: Mood | null; note: string | null; sentAt: string | null; entries: Entry[] }
export type SheetKid = Kid & { sheet: SheetData }
export type Collector = { childId: string; id: string; name: string; relationship: string; phone: string; isGuardian: boolean; hasCode: boolean }
export type PickupBoard = { day: string; here: (Kid & { people: Collector[] })[]; gone: Kid[] }
export type CodeHit = { person: { id: string; name: string; phone: string }; children: (Kid & { relationship: string })[]; notHere: { id: string; name: string; state: State }[] }
export type ReleaseBy = { personId?: string; name?: string; relationship?: string; verifiedBy?: 'code' | 'photo_id' | 'known' }
export type ChildRow = {
  id: string; firstName: string; lastName: string; preferredName: string | null; dob: string; ageMonths: number; status: string
  roomId: string | null; roomName: string | null; photoId: string | null; allergies: string[]; conditions: number; onMedicine: boolean
  guardian: { name: string; phone: string; relationship: string } | null
}
export type ChildFile = {
  child: { id: string; firstName: string; lastName: string; dob: string; status: string; roomName: string | null; ageMonths: number }
  people: { personId: string; fullName: string; phone: string; relationship: string; isGuardian: boolean; isEmergencyContact: boolean; canPickup: boolean }[]
  allergies: { id: string; name: string; severity: string; reaction: string | null; actionPlan: string | null }[]
  medications: { id: string; name: string; dose: string; schedule: string; instructions: string | null }[]
  photos: { id: string; isPrimary: boolean }[]
}
export type PayMethod = 'cash' | 'mobile_money' | 'bank' | 'card'
export type InvoiceStatus = 'paid' | 'overdue' | 'partial' | 'due'
export type Invoice = { id: string; number: string; childId: string; child: string; period: string; description: string; amount: number; discount: number; net: number; dueOn: string; paid: number; balance: number; status: InvoiceStatus }
export type Payment = { id: string; receiptNo: string; invoiceId: string; invoiceNumber: string; amount: number; method: PayMethod; paidOn: string; reference: string | null; note: string | null }
export type Ledger = { invoices: Invoice[]; payments: Payment[]; totals: { billed: number; paid: number; balance: number; overdue: number } }
export type FamilyRow = { id: string; fullName: string; phone: string; email: string | null; children: string[]; balance: number }
export type Family = { person: { id: string; fullName: string; phone: string; email: string | null }; children: { id: string; firstName: string; lastName: string; roomName: string | null }[]; fees: Ledger }
export type InboxRow = { id: string; subject: string; lastAt: string; childId: string; childName: string; roomName: string | null; parentName: string; lastText: string | null; lastFrom: 'staff' | 'guardian' | null; unread: number }
export type InboxMessage = { id: string; at: string; from: 'staff' | 'guardian'; authorName: string | null; text: string }
export type InboxThread = { id: string; subject: string; childId: string; childName: string; parentName: string; parentPhone: string; messages: InboxMessage[] }
export type GuardianOf = { personId: string; name: string; phone: string }
export type PhotoFile = { uri: string; type: string; name: string }
export type PhotoSource = { uri: string; headers: { authorization: string } }
export type IncidentKind = 'bump' | 'fall' | 'bite' | 'illness' | 'other'

export const reasonLabel: Record<Reason, string> = { sick: 'Unwell', family: 'Family', travel: 'Travelling', other: 'Other' }
export const ageLabel = (months: number) => (months < 12 ? `${months} mo` : `${Math.floor(months / 12)} y${months % 12 ? ` ${months % 12} mo` : ''}`)

/** Where the day's facts live. Implemented over the school's API; screens only know this. */
export interface SchoolDesk {
  dashboard(): Promise<Dashboard>
  rooms(): Promise<{ rooms: Room[]; restricted: boolean }>
  roster(roomId?: string): Promise<Roster>
  mark(childId: string, b: { status: 'present' | 'absent' | 'expected'; at?: string; reason?: Reason }): Promise<void>
  signInMany(childIds: ReadonlyArray<string>, at?: string): Promise<number>
  sheets(roomId?: string): Promise<{ day: string; children: SheetKid[] }>
  addEntries(b: { childIds: ReadonlyArray<string>; kind: EntryKind; at?: string; detail?: string; amount?: number | null }): Promise<{ added: number; skipped: number }>
  removeEntry(id: string): Promise<void>
  saveSheet(childId: string, b: { mood?: Mood | null; note?: string | null }): Promise<void>
  sendSheets(childIds: ReadonlyArray<string>): Promise<{ sent: number; skipped: number }>
  pickup(): Promise<PickupBoard>
  lookupCode(code: string): Promise<CodeHit>
  lookupPass(payload: string): Promise<CodeHit>
  uploadPhoto(childId: string, file: PhotoFile): Promise<void>
  photoSource(childId: string, photoId: string): Promise<PhotoSource | null>
  /** The signed-in staff member's own ID card, one face as a picture. */
  cardSource(side: 'front' | 'back'): Promise<PhotoSource | null>
  release(childIds: ReadonlyArray<string>, by: ReleaseBy): Promise<number>
  children(q?: string): Promise<ChildRow[]>
  childFile(id: string): Promise<ChildFile>
  families(q?: string): Promise<FamilyRow[]>
  family(id: string): Promise<Family>
  recordPayment(invoiceId: string, b: { amount: number; method: PayMethod; reference?: string | null; note?: string | null }): Promise<{ id: string; receiptNo: string }>
  addCharge(childId: string, b: { description: string; amount: number; dueOn: string }): Promise<void>
  inbox(): Promise<InboxRow[]>
  inboxThread(id: string): Promise<InboxThread>
  reply(id: string, text: string): Promise<void>
  unread(): Promise<number>
  messagingPolicy(): Promise<boolean>
  setMessagingPolicy(on: boolean): Promise<boolean>
  guardiansOf(childId: string): Promise<GuardianOf[]>
  startConversation(b: { childId: string; personId: string; subject: string; text: string }): Promise<string>
  reportIncident(b: { childId: string; kind: IncidentKind; what: string; actionTaken: string; parentTold: boolean }): Promise<void>
}

export type Filter = 'all' | State
export const countStates = (kids: ReadonlyArray<Kid>) => ({
  all: kids.length,
  expected: kids.filter((k) => k.state === 'expected').length,
  present: kids.filter((k) => k.state === 'present').length,
  out: kids.filter((k) => k.state === 'out').length,
  absent: kids.filter((k) => k.state === 'absent').length,
})
export const filterKids = (kids: ReadonlyArray<Kid>, f: Filter) => (f === 'all' ? kids : kids.filter((k) => k.state === f))
/** The change shown at once while the server confirms; the screen reloads if the server says no. */
export const withState = (kids: ReadonlyArray<Kid>, id: string, state: State, reason: Reason | null = null): Kid[] =>
  kids.map((k) => (k.id === id ? { ...k, state, absenceReason: state === 'absent' ? reason : null, in: state === 'present' ? k.in ?? 'now' : state === 'expected' || state === 'absent' ? null : k.in } : k))

export const entryKinds: ReadonlyArray<{ kind: EntryKind; label: string; icon: string }> = [
  { kind: 'meal', label: 'Meal', icon: 'utensils' }, { kind: 'drink', label: 'Drink', icon: 'sparkles' }, { kind: 'nap', label: 'Nap', icon: 'moon' },
  { kind: 'nappy', label: 'Nappy', icon: 'baby' }, { kind: 'toilet', label: 'Toilet', icon: 'check' }, { kind: 'activity', label: 'Activity', icon: 'palette' },
  { kind: 'outdoor', label: 'Outdoors', icon: 'leaf' }, { kind: 'medicine', label: 'Medicine', icon: 'pill' }, { kind: 'note', label: 'Note', icon: 'sticky-note' },
]
export const moods: ReadonlyArray<{ value: Mood; label: string }> = [{ value: 'happy', label: 'Happy' }, { value: 'calm', label: 'Calm' }, { value: 'tired', label: 'Tired' }, { value: 'upset', label: 'Upset' }]
export const presets: Partial<Record<EntryKind, ReadonlyArray<string>>> = {
  meal: ['Breakfast', 'Morning snack', 'Lunch', 'Afternoon snack'], drink: ['Water', 'Milk', 'Juice'], nappy: ['Wet', 'Dirty', 'Dry'], toilet: ['Wet', 'Dirty', 'Dry'],
  activity: ['Painting', 'Story time', 'Singing circle', 'Building blocks', 'Water play', 'Dancing'], outdoor: ['Garden play', 'Walk', 'Playground'],
}
const eaten = ['Ate nothing', 'Ate a little', 'Ate most', 'Ate all']
export const mins = (n: number) => (n >= 60 ? `${Math.floor(n / 60)}h${n % 60 ? ` ${n % 60}m` : ''}` : `${n} min`)
/** What an entry adds to its line: how much was eaten, or how long the nap was. */
export const amountText = (e: Entry) => (e.amount === null ? '' : e.kind === 'nap' ? mins(e.amount) : e.kind === 'meal' || e.kind === 'drink' ? (eaten[e.amount] ?? '').replace('Ate', e.kind === 'drink' ? 'Drank' : 'Ate') : '')
/** How many of the three things a parent looks for are there: entries, a mood, a note. */
export const progress = (s: SheetData) => [s.entries.length > 0, !!s.mood, !!s.note].filter(Boolean).length
export const needsText = (k: EntryKind) => k === 'medicine' || k === 'note'

export const payMethods: ReadonlyArray<{ value: PayMethod; label: string }> = [{ value: 'cash', label: 'Cash' }, { value: 'mobile_money', label: 'Mobile money' }, { value: 'bank', label: 'Bank' }, { value: 'card', label: 'Card' }]
export const le = (n: number) => `Le ${Math.round(n).toLocaleString('en-GB')}`
/** The six digits a parent reads out at the door. Anything else is not a code, so the desk does not call the server for it. */
export const isPickupCode = (s: string) => /^\d{6}$/.test(s)
/** A whole-leone amount typed by a person ("1,500" or "1500"); null when it is not a positive whole number. */
export const parseLeones = (s: string): number | null => { const t = s.replace(/[\s,]/g, ''); return /^\d{1,9}$/.test(t) && Number(t) > 0 ? Number(t) : null }

/** Who may open a conversation with a parent: the owner and manager always, the teacher and front desk only while the owner's switch is on. Replying is always allowed. */
export const canStartMessage = (role: 'owner' | 'manager' | 'frontdesk' | 'teacher', staffMayMessageParents: boolean) => role === 'owner' || role === 'manager' || staffMayMessageParents

/** A refresh that lands while a child's change is still saving must not undo it on screen: keep the local version for the children still saving. */
export const reconcile = (server: ReadonlyArray<Kid>, local: ReadonlyArray<Kid>, saving: ReadonlySet<string>): Kid[] =>
  saving.size === 0 ? [...server] : server.map((k) => (saving.has(k.id) ? local.find((l) => l.id === k.id) ?? k : k))

/** The six-digit code or the QR pass a parent shows. A pass is `GSP1|code|expiry|signature`; the server checks it, the phone only recognises its shape. */
export const looksLikePass = (s: string) => /^GSP1\|\d{6}\|\d{9,12}\|[\w-]{20,64}$/.test(s)
