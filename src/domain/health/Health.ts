import type { ChildId } from '../shared/Ids'

export type MedicineConsent = Readonly<{
  id: string
  childId: ChildId
  medicine: string
  dose: string
  reason: string
  from: Date
  until: Date
  requestedBy: string
  signedBy?: string
  signedAt?: Date
}>

// A dose the room team gave. Always recorded with a witness, so a parent can see who did what.
export type DoseLog = Readonly<{ id: string; childId: ChildId; consentId: string; medicine: string; dose: string; givenAt: Date; givenBy: string; witnessedBy?: string }>

export type IncidentKind = 'bump' | 'fall' | 'bite' | 'illness' | 'allergic' | 'other'
export type Severity = 'minor' | 'moderate'

export type Incident = Readonly<{
  id: string
  childId: ChildId
  at: Date
  kind: IncidentKind
  severity?: Severity
  what: string
  firstAid: string
  staffName: string
  acknowledgedAt?: Date
}>

export type Immunisation = Readonly<{ id: string; childId: ChildId; vaccine: string; dueOn: Date; givenOn?: Date }>
export type ImmunisationStatus = 'given' | 'upcoming' | 'due' | 'overdue'

// The arrival check: temperature and how the child looked, recorded by the room team at the door.
export type HealthCheck = Readonly<{ childId: ChildId; at: Date; temperatureC: number; looksWell: boolean; by: string }>

export const FEVER_C = 37.5

export const hasFever = (h: HealthCheck) => h.temperatureC >= FEVER_C

export const isSigned = (c: MedicineConsent) => !!c.signedAt
export const consentActive = (c: MedicineConsent, now: Date) => isSigned(c) && c.from <= now && now <= c.until
export const needsSignature = (c: MedicineConsent, now: Date) => !isSigned(c) && c.until >= now
export const needsAcknowledgement = (i: Incident) => !i.acknowledgedAt

const DAY = 86_400_000
export function immunisationStatus(i: Immunisation, now: Date): ImmunisationStatus {
  if (i.givenOn) return 'given'
  const days = Math.ceil((i.dueOn.getTime() - now.getTime()) / DAY)
  if (days < 0) return 'overdue'
  return days <= 30 ? 'due' : 'upcoming'
}

export interface HealthRepository {
  consents(childId: ChildId): Promise<ReadonlyArray<MedicineConsent>>
  doses(childId: ChildId): Promise<ReadonlyArray<DoseLog>>
  incidents(childId: ChildId): Promise<ReadonlyArray<Incident>>
  immunisations(childId: ChildId): Promise<ReadonlyArray<Immunisation>>
  todaysCheck(childId: ChildId): Promise<HealthCheck | null>
  sign(childId: ChildId, consentId: string, name: string, at: Date): Promise<void>
  acknowledge(childId: ChildId, incidentId: string, at: Date): Promise<void>
}
