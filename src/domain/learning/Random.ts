export type Rng = () => number

// Small seeded generator (mulberry32) so a round can be reproduced in tests.
export function seeded(seed: number): Rng {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export const pick = <T>(xs: ReadonlyArray<T>, rng: Rng): T => xs[Math.floor(rng() * xs.length)] as T

export function shuffle<T>(xs: ReadonlyArray<T>, rng: Rng): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j] as T, a[i] as T] }
  return a
}

export const sample = <T>(xs: ReadonlyArray<T>, n: number, rng: Rng): T[] => shuffle(xs, rng).slice(0, n)

// Weighted draw without replacement: heavier items are more likely to come first.
export function pickWeighted<T>(items: ReadonlyArray<T>, weightOf: (t: T) => number, n: number, rng: Rng): T[] {
  const pool = items.map((item) => ({ item, w: Math.max(0.0001, weightOf(item)) }))
  const out: T[] = []
  while (out.length < n && pool.length > 0) {
    const total = pool.reduce((t, p) => t + p.w, 0)
    let r = rng() * total
    let idx = 0
    for (; idx < pool.length - 1; idx += 1) { r -= (pool[idx] as { w: number }).w; if (r <= 0) break }
    out.push((pool.splice(idx, 1)[0] as { item: T }).item)
  }
  return out
}
