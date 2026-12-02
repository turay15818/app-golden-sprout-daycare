import { asId, type ChildId, type GuardianId, type InvoiceId, type MessageId, type PhotoId, type ReceiptId, type RoomId, type StaffId, type ThreadId } from '../../domain/shared/Ids'
import type { Child, Room, KeyCarer } from '../../domain/child/Child'
import type { Collector } from '../../domain/child/Collector'
import type { DailySheet } from '../../domain/dailySheet/DailySheet'
import type { Photo } from '../../domain/media/Photo'
import type { Message, Thread } from '../../domain/messaging/Messaging'
import type { Invoice, Receipt } from '../../domain/billing/Billing'
import { leone } from '../../domain/billing/Money'
import type { CalendarEvent } from '../../domain/calendar/CalendarEvent'
import type { Milestone, WeeklyNote } from '../../domain/development/Development'
import type { Nursery } from '../../domain/nursery/Nursery'

// Realistic data so every screen has something to show before the API exists.
// Demo data is anchored to "now" so the day always reads sensibly, whatever time you open the app.
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000)
const daysAgo = (n: number, h = 10) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(h, 0, 0, 0); return d }
const daysAhead = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(17, 30, 0, 0); return d }

export const guardianId = asId<GuardianId>('g-aminata-mum')

const rooms: Record<string, Room> = {
  toddlers: { id: asId<RoomId>('room-toddlers'), name: 'Toddlers', stage: 'toddlers', ages: '1 – 2 years' },
  infants: { id: asId<RoomId>('room-infants'), name: 'Infants', stage: 'infants', ages: '3 – 12 months' },
}
const hawa: KeyCarer = { id: asId<StaffId>('s-hawa'), name: 'Hawa Sesay', role: 'Toddler room lead' }
const mariama: KeyCarer = { id: asId<StaffId>('s-mariama'), name: 'Mariama Conteh', role: 'Infant room lead' }

export const aminataId = asId<ChildId>('c-aminata')
export const ibrahimId = asId<ChildId>('c-ibrahim')

export const children: Child[] = [
  { id: aminataId, firstName: 'Aminata', lastName: 'Kamara', dateOfBirth: new Date(2025, 1, 14), room: rooms.toddlers, keyCarer: hawa, allergies: ['Peanuts'] },
  { id: ibrahimId, firstName: 'Ibrahim', lastName: 'Kamara', dateOfBirth: new Date(2026, 4, 2), room: rooms.infants, keyCarer: mariama, allergies: [] },
]

export const sheets: Record<string, DailySheet> = {
  [aminataId]: {
    childId: aminataId, date: new Date(), updatedAt: ago(20),
    entries: [
      { kind: 'arrival', at: ago(360), by: hawa.id, mood: 'happy', note: 'Slept well, says Mum.' },
      { kind: 'feed', at: ago(340), by: hawa.id, meal: 'breakfast', what: 'Pap and banana', ate: 'all' },
      { kind: 'nappy', at: ago(230), by: hawa.id, state: 'wet' },
      { kind: 'activity', at: ago(210), by: hawa.id, title: 'Outside', detail: 'Sandpit with Sia; dug a very deep hole.' },
      { kind: 'feed', at: ago(145), by: hawa.id, meal: 'lunch', what: 'Rice and groundnut stew', ate: 'most' },
      { kind: 'nap', at: ago(65), by: hawa.id, settledMinutes: 4 },
    ],
  },
  [ibrahimId]: {
    childId: ibrahimId, date: new Date(), updatedAt: ago(150),
    entries: [
      { kind: 'arrival', at: ago(345), by: mariama.id, mood: 'calm' },
      { kind: 'feed', at: ago(300), by: mariama.id, meal: 'bottle', what: '150 ml expressed milk', ate: 'all' },
      { kind: 'nap', at: ago(270), by: mariama.id, endedAt: ago(215) },
      { kind: 'nappy', at: ago(205), by: mariama.id, state: 'soiled' },
      { kind: 'activity', at: ago(180), by: mariama.id, title: 'Tummy time', detail: 'Lifted his head for a full song.' },
    ],
  },
}

export const collectors: Collector[] = [
  { id: 'col-1', childId: aminataId, name: 'Fatmata Kamara (Mum)', relationship: 'Mother', phone: '+232 76 000 100', photoOnFile: true },
  { id: 'col-2', childId: aminataId, name: 'Mohamed Kamara', relationship: 'Father', phone: '+232 76 000 101', photoOnFile: true },
  { id: 'col-3', childId: aminataId, name: 'Mariama Kamara', relationship: 'Grandmother', phone: '+232 77 000 102', photoOnFile: true, password: 'sunflower' },
  { id: 'col-4', childId: ibrahimId, name: 'Fatmata Kamara (Mum)', relationship: 'Mother', phone: '+232 76 000 100', photoOnFile: true },
]

const tones = ['#0F6E73', '#F2B134', '#B8405E', '#2F8A5B', '#5B3F8A', '#084A4E', '#C96F2D', '#4FC6CA', '#9B7ED1']
export const photos: Photo[] = Array.from({ length: 18 }, (_, i) => ({
  id: asId<PhotoId>(`p-${i}`),
  takenAt: daysAgo(Math.floor(i / 3), 10 + (i % 3) * 2),
  by: hawa.id,
  caption: ['Painted a yellow bus', 'Sandpit engineering', 'Story time', 'Lunch faces', 'First steps on the deck', 'Water play'][i % 6],
  children: [i % 4 === 3 ? ibrahimId : aminataId],
  kind: i % 5 === 2 ? 'video' : 'photo',
  url: '', thumbnailUrl: '',
  tone: tones[i % tones.length],
}))

const t1 = asId<ThreadId>('t-hawa'), t2 = asId<ThreadId>('t-office'), t3 = asId<ThreadId>('t-mariama')
const msg = (id: string, threadId: ThreadId, at: Date, from: 'guardian' | 'staff', authorName: string, text: string, readAt?: Date): Message =>
  ({ id: asId<MessageId>(id), threadId, at, from, authorName, text, readAt })

export const messages: Record<string, Message[]> = {
  [t1]: [
    msg('m1', t1, ago(23), 'staff', 'Hawa', 'Aminata settled for her nap in four minutes today. New record!'),
    msg('m2', t1, ago(21), 'guardian', 'You', 'Her grandmother will collect at 16:30 today — Mariama Kamara, password sunflower.', ago(21)),
    msg('m3', t1, ago(20), 'staff', 'Hawa', 'Noted, thank you. Photo on file matches.'),
  ],
  [t2]: [
    msg('m4', t2, daysAgo(1, 9), 'staff', 'Office', 'Reminder: the November fee is due on the 1st. You can pay from the Fees tab.', daysAgo(1, 9)),
  ],
  [t3]: [
    msg('m5', t3, ago(150), 'staff', 'Mariama', 'Ibrahim lifted his head for a whole song at tummy time. Video in Moments.'),
  ],
}

export const threads: Thread[] = [
  { id: t1, childId: aminataId, recipient: { kind: 'roomLead', staffId: hawa.id, name: 'Hawa · Toddlers' }, subject: 'Toddlers room', lastMessage: messages[t1][2], unread: 1 },
  { id: t2, childId: aminataId, recipient: { kind: 'office', name: 'Office' }, subject: 'Office', lastMessage: messages[t2][0], unread: 0 },
  { id: t3, childId: ibrahimId, recipient: { kind: 'roomLead', staffId: mariama.id, name: 'Mariama · Infants' }, subject: 'Infants room', lastMessage: messages[t3][0], unread: 1 },
]

export const invoices: Invoice[] = [
  { id: asId<InvoiceId>('inv-2026-11-a'), childId: aminataId, period: 'November 2026', issuedAt: daysAgo(10), dueAt: daysAhead(5),
    lines: [{ description: 'Toddlers, five days a week', amount: leone(2400) }, { description: 'Lunch and snacks', amount: leone(350) }], paid: leone(1700) },
  { id: asId<InvoiceId>('inv-2026-10-a'), childId: aminataId, period: 'October 2026', issuedAt: daysAgo(40), dueAt: daysAgo(30),
    lines: [{ description: 'Toddlers, five days a week', amount: leone(2400) }, { description: 'Lunch and snacks', amount: leone(350) }], paid: leone(2750) },
  { id: asId<InvoiceId>('inv-2026-11-i'), childId: ibrahimId, period: 'November 2026', issuedAt: daysAgo(10), dueAt: daysAhead(5),
    lines: [{ description: 'Infants, five days a week', amount: leone(2600) }, { description: 'Sibling discount', amount: leone(-260) }], paid: leone(2340) },
]

export const receipts: Receipt[] = [
  { id: asId<ReceiptId>('RCT-0442'), invoiceId: invoices[0].id, at: daysAgo(12), amount: leone(1000), method: 'orange_money', reference: 'OM-7731902' },
  { id: asId<ReceiptId>('RCT-0431'), invoiceId: invoices[0].id, at: daysAgo(26), amount: leone(700), method: 'orange_money', reference: 'OM-7730114' },
  { id: asId<ReceiptId>('RCT-0402'), invoiceId: invoices[1].id, at: daysAgo(58), amount: leone(2750), method: 'cash', reference: 'Counter 1' },
]

export const nursery: Nursery = {
  name: 'Golden Sprout Daycare',
  tagline: 'Where every day begins well',
  address: 'Freetown, Sierra Leone',
}

const at = (n: number, h: number, m = 0) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, m, 0, 0); return d }

export const events: CalendarEvent[] = [
  { id: 'ev-leaf', title: 'Leaf printing and autumn colours', kind: 'activity', start: at(1, 10), end: at(1, 11, 30), allDay: false, where: 'Toddlers room', detail: 'We collect leaves in the garden, then print them with paint. Please send a spare top that can get messy.', bring: ['Spare top'], needsReply: false },
  { id: 'ev-photo', title: 'Class photo day', kind: 'photoDay', start: at(3, 9), end: at(3, 12), allDay: false, where: 'Garden', detail: 'Photos are taken room by room from 9 o\'clock. Wear something bright.', needsReply: false },
  { id: 'ev-walk', title: 'Nature walk to the Botanic Garden', kind: 'trip', start: at(6, 9, 30), end: at(6, 13), allDay: false, where: 'Departs from the front gate', detail: 'A guided walk with a picnic lunch. Two carers for every five children. We need your permission for your child to join.', bring: ['Sun hat', 'Water bottle', 'Spare clothes'], cost: leone(50), needsReply: true, replyBy: at(4, 17) },
  { id: 'ev-ptc', title: 'Parent and teacher chats', kind: 'meeting', start: at(9, 15), end: at(9, 18), allDay: false, where: 'Reception', detail: 'Fifteen minutes with your key carer to talk about progress and next steps. Pick a time that suits you.', needsReply: true, replyBy: at(7, 17) },
  { id: 'ev-health', title: 'Visiting nurse: check-ups', kind: 'health', start: at(11, 9), end: at(11, 12), allDay: false, where: 'Quiet room', detail: 'Height, weight and a quick health check for every child. Results are sent to you in Messages.', needsReply: false },
  { id: 'ev-training', title: 'Staff training day: nursery closed', kind: 'closure', start: at(13, 0), end: at(13, 23, 59), allDay: true, detail: 'Our team trains in paediatric first aid. The nursery reopens the next morning at the usual time.', needsReply: false },
  { id: 'ev-sports', title: 'Sports morning', kind: 'celebration', start: at(15, 9), end: at(15, 11), allDay: false, where: 'Garden', detail: 'Parents are welcome to cheer from the shade. Egg and spoon race for the grown-ups.', bring: ['Trainers'], needsReply: false },
  { id: 'ev-craft', title: 'Clay and pottery', kind: 'activity', start: at(18, 10), end: at(18, 11), allDay: false, where: 'Toddlers room', needsReply: false },
  { id: 'ev-story', title: 'Story hour with a guest reader', kind: 'activity', start: at(21, 14), end: at(21, 15), allDay: false, where: 'Reading corner', needsReply: false },
  { id: 'ev-past', title: 'Harvest songs and dance', kind: 'celebration', start: at(-3, 10), end: at(-3, 11), allDay: false, where: 'Hall', needsReply: false },
]

const weeksAgo = (w: number, d = 0) => at(-(w * 7 + d), 11)
const m = (id: string, childId: ChildId, area: Milestone['area'], title: string, achievedAt: Date, firstTime: boolean, staffName: string, note?: string): Milestone => ({ id, childId, area, title, achievedAt, firstTime, staffName, note })

export const milestones: Milestone[] = [
  m('m1', aminataId, 'language', 'Said her first two-word sentence: "more mango"', weeksAgo(0, 2), true, 'Hawa Sesay', 'She said it at snack time and then grinned at everyone to check we had heard.'),
  m('m2', aminataId, 'social', 'Shared her blocks with a friend', weeksAgo(1, 1), true, 'Hawa Sesay'),
  m('m3', aminataId, 'movement', 'Climbed the low slide all by herself', weeksAgo(1, 4), true, 'Hawa Sesay'),
  m('m4', aminataId, 'selfCare', 'Drank from an open cup without help', weeksAgo(2, 0), false, 'Hawa Sesay'),
  m('m5', aminataId, 'creative', 'Painted with big, brave whole-arm strokes', weeksAgo(2, 3), false, 'Hawa Sesay'),
  m('m6', aminataId, 'language', 'Pointed to and named five body parts', weeksAgo(3, 1), false, 'Hawa Sesay'),
  m('m7', aminataId, 'thinking', 'Matched every shape in the sorter', weeksAgo(4, 2), true, 'Hawa Sesay'),
  m('m8', aminataId, 'movement', 'Kicked a ball forward on purpose', weeksAgo(5, 0), false, 'Hawa Sesay'),
  m('m9', aminataId, 'social', 'Waved goodbye to Mum without tears', weeksAgo(6, 3), true, 'Hawa Sesay', 'A big morning for you both.'),
  m('m10', ibrahimId, 'movement', 'Rolled from back to tummy', weeksAgo(0, 1), true, 'Mariama Conteh'),
  m('m11', ibrahimId, 'social', 'First belly laugh at peek-a-boo', weeksAgo(1, 2), true, 'Mariama Conteh', 'It made the whole room laugh.'),
  m('m12', ibrahimId, 'thinking', 'Held a rattle and shook it deliberately', weeksAgo(2, 2), false, 'Mariama Conteh'),
]

export const weeklyNotes: Record<string, WeeklyNote> = {
  [aminataId]: { weekOf: weeksAgo(0, 4), staffName: 'Hawa Sesay', text: 'Aminata is finding her voice. Two-word sentences are arriving every day, and she loves leading the singing circle. Next we will practise taking turns with the big blocks.' },
  [ibrahimId]: { weekOf: weeksAgo(0, 4), staffName: 'Mariama Conteh', text: 'Ibrahim is stronger every day and loves tummy time by the window. He settles quickly for naps now.' },
}
