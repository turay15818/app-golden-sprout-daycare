import type { Connectivity } from '../../domain/outbox/Outbox'

// Stand-in until a real network monitor (NetInfo) is added: online unless someone switches it off.
// The "Work offline" switch in Notifications and offline uses this, so the queue can be shown at a pitch.
export class ManualConnectivity implements Connectivity {
  private online = true
  private listeners = new Set<(online: boolean) => void>()
  isOnline() { return this.online }
  set(online: boolean) { if (online === this.online) return; this.online = online; this.listeners.forEach((l) => l(online)) }
  subscribe(l: (online: boolean) => void) { this.listeners.add(l); return () => { this.listeners.delete(l) } }
}
