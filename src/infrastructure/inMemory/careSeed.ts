import type { DoseLog, HealthCheck, Immunisation, Incident, MedicineConsent } from '../../domain/health/Health'
import type { Allergen, DayRoutine, MenuDay } from '../../domain/insights/Insights'
import { aminataId, ibrahimId } from './seed'

// Demo data for the care features. Dates are relative to now so the screens always read sensibly.
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000)
const day = (offset: number, h = 12) => { const d = new Date(); d.setDate(d.getDate() + offset); d.setHours(h, 0, 0, 0); return d }

export const consents: MedicineConsent[] = [
  { id: 'mc-1', childId: aminataId, medicine: 'Paracetamol syrup', dose: '5 ml, up to 3 times a day', reason: 'Teething pain', from: day(-2, 8), until: day(5, 18), requestedBy: 'Hawa Sesay' },
  { id: 'mc-2', childId: aminataId, medicine: 'Amoxicillin', dose: '2.5 ml, twice a day', reason: 'Ear infection (doctor prescribed)', from: day(-12, 8), until: day(-5, 18), requestedBy: 'Hawa Sesay', signedBy: 'Fatmata Kamara', signedAt: day(-12, 7) },
  { id: 'mc-3', childId: ibrahimId, medicine: 'Vitamin D drops', dose: '3 drops, once a day', reason: 'Daily supplement', from: day(-20, 8), until: day(40, 18), requestedBy: 'Mariama Conteh', signedBy: 'Fatmata Kamara', signedAt: day(-20, 7) },
]

export const doses: DoseLog[] = [
  { id: 'd-1', childId: aminataId, consentId: 'mc-2', medicine: 'Amoxicillin', dose: '2.5 ml', givenAt: day(-6, 12), givenBy: 'Hawa Sesay', witnessedBy: 'Isatu Bangura' },
  { id: 'd-2', childId: aminataId, consentId: 'mc-2', medicine: 'Amoxicillin', dose: '2.5 ml', givenAt: day(-6, 8), givenBy: 'Hawa Sesay', witnessedBy: 'Isatu Bangura' },
  { id: 'd-3', childId: ibrahimId, consentId: 'mc-3', medicine: 'Vitamin D drops', dose: '3 drops', givenAt: day(-1, 9), givenBy: 'Mariama Conteh', witnessedBy: 'Isatu Bangura' },
]

export const incidents: Incident[] = [
  { id: 'inc-1', childId: aminataId, at: ago(95), kind: 'bump', severity: 'minor', what: 'Bumped her forehead on the low table while running in the play area.', firstAid: 'Cold compress for 10 minutes. No swelling or redness. Watched for the next hour: playing as normal.', staffName: 'Hawa Sesay' },
  { id: 'inc-2', childId: aminataId, at: day(-9, 11), kind: 'bite', severity: 'minor', what: 'Another child bit her arm during a toy dispute. Skin not broken.', firstAid: 'Cleaned with water, comforted. Both families were told.', staffName: 'Hawa Sesay', acknowledgedAt: day(-9, 17) },
]

const due = (id: string, childId: typeof aminataId, vaccine: string, dueIn: number, given?: number): Immunisation =>
  ({ id, childId, vaccine, dueOn: day(dueIn), ...(given === undefined ? {} : { givenOn: day(given) }) })
export const immunisations: Immunisation[] = [
  due('im-1', aminataId, 'BCG', -600, -590), due('im-2', aminataId, 'Pentavalent dose 3', -480, -470), due('im-3', aminataId, 'Measles and rubella dose 1', -200, -196),
  due('im-4', aminataId, 'Vitamin A supplement', 12), due('im-5', aminataId, 'Measles and rubella dose 2', -4),
  due('im-6', ibrahimId, 'BCG', -150, -148), due('im-7', ibrahimId, 'Pentavalent dose 1', -80, -75), due('im-8', ibrahimId, 'Pentavalent dose 2', 18),
]

export const checks: Record<string, HealthCheck> = {
  [aminataId]: { childId: aminataId, at: ago(358), temperatureC: 36.7, looksWell: true, by: 'Hawa Sesay' },
  [ibrahimId]: { childId: ibrahimId, at: ago(350), temperatureC: 36.9, looksWell: true, by: 'Mariama Conteh' },
}

const meals = (breakfast: string, lunch: string, snack: string, extra: { b?: Allergen[]; l?: Allergen[]; s?: Allergen[] } = {}) => [
  { meal: 'breakfast' as const, name: breakfast, allergens: extra.b ?? [] },
  { meal: 'lunch' as const, name: lunch, allergens: extra.l ?? [] },
  { meal: 'snack' as const, name: snack, allergens: extra.s ?? [] },
]
export const weekMenu = (from: Date): MenuDay[] => {
  const plan = [
    meals('Pap with banana', 'Rice with cassava leaf and fish', 'Watermelon slices', { l: ['fish'] }),
    meals('Oats with milk', 'Jollof rice and chicken', 'Groundnut biscuit', { b: ['milk'], s: ['peanuts'] }),
    meals('Bread and egg', 'Rice with potato leaf', 'Pineapple', { b: ['gluten', 'eggs'] }),
    meals('Pap with banana', 'Plantain and bean stew', 'Boiled sweet potato'),
    meals('Cornflakes and milk', 'Rice with groundnut soup', 'Mango', { b: ['milk', 'gluten'], l: ['peanuts'] }),
  ]
  const monday = new Date(from); monday.setHours(12, 0, 0, 0); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return plan.map((items, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return { date: d, items } })
}

// Fourteen days of a plausible routine. Aminata's naps have shortened over the last three days, so the insight has something real to say.
export const routine = (childId: string, until: Date): DayRoutine[] => {
  const dates: Date[] = []
  for (let back = 13; back >= 0; back -= 1) { const d = new Date(until); d.setDate(d.getDate() - back); d.setHours(12, 0, 0, 0); dates.push(d) }
  const school = dates.filter((d) => d.getDay() !== 0 && d.getDay() !== 6)
  const n = school.length
  // Counted from the most recent school day backwards, so the story is the same whatever day of the week it is.
  const steadyNap = [90, 88, 95, 91, 86, 94, 89, 92, 90, 87, 93, 90, 91]
  const babyNap = [70, 75, 68, 72, 74, 71, 73, 69, 72, 70, 74, 71, 73]
  const steadyAte = [2.7, 2.5, 2.8, 2.6, 2.4, 2.7, 2.6, 2.5, 2.7, 2.6, 2.5, 2.7, 2.6]
  const babyAte = [2.2, 2.4, 2.1, 2.3, 2.2, 2.4, 2.3, 2.2, 2.3, 2.1, 2.4, 2.2, 2.3]
  const recentNap = [58, 62, 60] // oldest to newest of the last three school days
  return dates.map((d) => {
    const idx = school.findIndex((x) => x.getTime() === d.getTime())
    if (idx < 0) return { date: d, napMinutes: 0, ate: 0, present: false }
    const fromEnd = n - 1 - idx
    const napBase = childId === aminataId ? steadyNap : babyNap
    const nap = childId === aminataId && fromEnd < 3 ? recentNap[2 - fromEnd] ?? 60 : napBase[fromEnd] ?? 80
    return { date: d, napMinutes: nap, ate: (childId === aminataId ? steadyAte : babyAte)[fromEnd] ?? 2.5, present: true }
  })
}
