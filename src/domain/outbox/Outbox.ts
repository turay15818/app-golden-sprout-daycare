import type { RsvpAnswer } from '../calendar/CalendarEvent'

// Things a parent can do with no signal. Plain data, so they survive the app being closed.
export type Command =
  | { type: 'rsvp'; eventId: string; childId: string; answer: RsvpAnswer; at: number }
  | { type: 'acknowledgeIncident'; childId: string; incidentId: string; at: number }
  | { type: 'signConsent'; childId: string; consentId: string; name: string; at: number }

export interface OutboxStore {
  load(): Promise<ReadonlyArray<Command>>
  save(commands: ReadonlyArray<Command>): Promise<void>
}

export interface Connectivity {
  isOnline(): boolean
  subscribe(listener: (online: boolean) => void): () => void
}
