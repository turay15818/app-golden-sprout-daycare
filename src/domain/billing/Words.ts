import type { Money } from './Money'

const ones = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

function below1000(n: number): string {
  const parts: string[] = []
  const h = Math.floor(n / 100)
  const r = n % 100
  if (h) parts.push(`${ones[h]} hundred`)
  if (r) {
    if (h) parts.push('and')
    parts.push(r < 20 ? ones[r] : `${tens[Math.floor(r / 10)]}${r % 10 ? `-${ones[r % 10]}` : ''}`)
  }
  return parts.join(' ')
}

export function numberInWords(n: number): string {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('numberInWords expects a non-negative integer')
  if (n === 0) return 'zero'
  const scales: ReadonlyArray<readonly [number, string]> = [[1_000_000_000, 'billion'], [1_000_000, 'million'], [1_000, 'thousand']]
  const out: string[] = []
  let rest = n
  for (const [size, name] of scales) {
    const q = Math.floor(rest / size)
    if (q) { out.push(`${below1000(q)} ${name}`); rest %= size }
  }
  if (rest) out.push(rest < 100 && out.length ? `and ${below1000(rest)}` : below1000(rest))
  return out.join(' ')
}

// "Two thousand four hundred Leones only" — the form printed on formal receipts.
export function amountInWords(m: Money): string {
  const words = numberInWords(Math.abs(m.amount))
  return `${words.charAt(0).toUpperCase()}${words.slice(1)} Leones only`
}
