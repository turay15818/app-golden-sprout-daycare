import type { Reason, Roster } from './School'
import { withState } from './School'

/** Register changes made with no signal. Plain data so they survive the app closing. `at` is the real moment it was done (ISO), `label` names who it was for in plain words. */
export type QueuedAction = { id: string; userId: string; at: string; label: string } & (
  | { kind: 'mark'; childId: string; status: 'present' | 'absent' | 'expected'; reason?: Reason }
  | { kind: 'signInMany'; childIds: ReadonlyArray<string> }
)

export interface QueueStore {
  load(): Promise<ReadonlyArray<QueuedAction>>
  save(items: ReadonlyArray<QueuedAction>): Promise<void>
}

/** Work waiting on this phone, so screens can say so and the app can send it when the signal is back. */
export interface OfflineWork {
  waiting(): number
  problems(): ReadonlyArray<string>
  clearProblems(): void
  subscribe(listener: () => void): () => void
  flush(): Promise<void>
}

/** A roster with the saved changes shown on top, so what the teacher did stays visible until it has been sent. */
export function overlay(roster: Roster, items: ReadonlyArray<QueuedAction>): Roster {
  let kids = roster.children
  for (const a of items) {
    if (a.kind === 'mark') kids = withState(kids, a.childId, a.status, a.reason ?? null)
    else for (const id of a.childIds) { const k = kids.find((x) => x.id === id); if (k && (k.state === 'expected' || k.state === 'absent')) kids = withState(kids, id, 'present') }
  }
  return { ...roster, children: kids as Roster['children'] }
}
