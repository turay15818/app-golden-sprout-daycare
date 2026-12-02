// Presentation-only formatting. Domain stays free of locale decisions.
const pad = (n: number) => String(n).padStart(2, '0')

export const clockTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`

export const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

export function relativeDay(d: Date, now: Date): string {
  const days = Math.round((new Date(now.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 86_400_000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function shortStamp(d: Date, now: Date): string {
  return sameDay(d, now) ? clockTime(d) : relativeDay(d, now)
}

export const longDate = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

export function duration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

export function greeting(now: Date): string {
  const h = now.getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}
