export type NotificationCategory = 'safety' | 'daily' | 'calendar' | 'fees' | 'chat'

export type NotificationPrefs = Readonly<Record<NotificationCategory, boolean>>

export const categories: ReadonlyArray<{ id: NotificationCategory; title: string; detail: string; locked?: boolean }> = [
  { id: 'safety', title: 'Safety and health', detail: 'Incidents, fever, medicine given, pickup alerts', locked: true },
  { id: 'daily', title: 'Daily updates', detail: 'Arrival, meals, naps and photos' },
  { id: 'calendar', title: 'Calendar', detail: 'Trips, permission slips, closures' },
  { id: 'fees', title: 'Fees', detail: 'Invoices, reminders and receipts' },
  { id: 'chat', title: 'Chat', detail: 'Messages from the room team and office' },
]

export const defaultPrefs: NotificationPrefs = { safety: true, daily: true, calendar: true, fees: true, chat: true }

// Safety alerts can never be switched off: a parent must always hear about an incident.
export const withChange = (p: NotificationPrefs, id: NotificationCategory, on: boolean): NotificationPrefs => (id === 'safety' ? p : { ...p, [id]: on })

export interface NotificationPrefsStore {
  load(): Promise<NotificationPrefs>
  save(p: NotificationPrefs): Promise<void>
}
