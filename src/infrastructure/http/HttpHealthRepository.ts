import type { DoseLog, HealthCheck, HealthRepository, Immunisation, Incident, IncidentKind, MedicineConsent } from '../../domain/health/Health'
import type { ChildId } from '../../domain/shared/Ids'
import { ApiClient } from './ApiClient'

type Hub = {
  consents: { id: string; medicine: string; dose: string; reason: string | null; from: string | null; until: string | null; signedOn: string | null; signedBy: string | null }[]
  incidents: { id: string; kind: string; what: string; actionTaken: string | null; at: string; acknowledgedAt: string | null; staffName: string }[]
  doses: { id: string; medicine: string; day: string; at: string | null; consentId: string | null }[]
}

const KINDS: ReadonlyArray<IncidentKind> = ['bump', 'fall', 'bite', 'illness', 'allergic', 'other']
const day = (s: string) => new Date(`${s}T00:00:00`)
const FAR = new Date('2099-12-31T23:59:59')

/**
 * Medicines and consent, incident reports and doses, from one call per child (shared by the four lists on the Health screen).
 * The nursery keeps no vaccination record or arrival check in the system yet, so those come back empty rather than invented.
 */
export class HttpHealthRepository implements HealthRepository {
  private loads = new Map<string, { at: number; p: Promise<Hub> }>()
  constructor(private readonly api: ApiClient, private readonly now: () => number = Date.now) {}

  // Sharing one call between the lists is only for the moment a screen opens; a later open asks again, and signing forgets it.
  private hub(childId: ChildId): Promise<Hub> {
    const hit = this.loads.get(childId)
    if (hit && this.now() - hit.at < 3000) return hit.p
    const p = this.api.call<Hub>('GET', `/children/${childId}/health`)
    this.loads.set(childId, { at: this.now(), p })
    p.catch(() => this.loads.delete(childId))
    return p
  }

  async consents(childId: ChildId): Promise<ReadonlyArray<MedicineConsent>> {
    return (await this.hub(childId)).consents.map((m) => ({
      id: m.id, childId, medicine: m.medicine, dose: m.dose, reason: m.reason || 'Given as the nursery was asked',
      from: m.from ? day(m.from) : new Date(0), until: m.until ? new Date(`${m.until}T23:59:59`) : FAR,
      requestedBy: 'The nursery', signedBy: m.signedBy ?? undefined, signedAt: m.signedOn ? day(m.signedOn) : undefined,
    }))
  }

  async doses(childId: ChildId): Promise<ReadonlyArray<DoseLog>> {
    return (await this.hub(childId)).doses.map((d) => ({
      id: d.id, childId, consentId: d.consentId ?? '', medicine: d.medicine, dose: '', givenAt: d.at ? new Date(`${d.day}T${d.at.slice(0, 5)}:00`) : day(d.day), givenBy: 'The room team',
    }))
  }

  async incidents(childId: ChildId): Promise<ReadonlyArray<Incident>> {
    return (await this.hub(childId)).incidents.map((i) => ({
      id: i.id, childId, at: new Date(i.at), kind: (KINDS as ReadonlyArray<string>).includes(i.kind) ? (i.kind as IncidentKind) : 'other',
      what: i.what, firstAid: i.actionTaken || 'The room team looked after your child.', staffName: i.staffName, acknowledgedAt: i.acknowledgedAt ? new Date(i.acknowledgedAt) : undefined,
    }))
  }

  async immunisations(): Promise<ReadonlyArray<Immunisation>> { return [] }
  async todaysCheck(): Promise<HealthCheck | null> { return null }

  async sign(childId: ChildId, consentId: string, name: string): Promise<void> {
    await this.api.call('POST', `/children/${childId}/consents/${consentId}/sign`, { name })
    this.loads.delete(childId)
  }
  async acknowledge(childId: ChildId, incidentId: string): Promise<void> {
    await this.api.call('POST', `/children/${childId}/incidents/${incidentId}/acknowledge`)
    this.loads.delete(childId)
  }
}
