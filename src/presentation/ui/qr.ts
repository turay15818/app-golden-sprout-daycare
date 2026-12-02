// The pure-JS encoder core (no Buffer, no canvas), so it runs on Hermes without polyfills.
import { create } from 'qrcode/lib/core/qrcode'

// Rows of runs, drawn as rects, so a code is a few hundred shapes rather than thousands.
export function qrRuns(value: string): { size: number; runs: ReadonlyArray<readonly [number, number, number]> } {
  const { modules } = create(value, { errorCorrectionLevel: 'M' })
  const runs: Array<readonly [number, number, number]> = []
  for (let y = 0; y < modules.size; y += 1) {
    let x = 0
    while (x < modules.size) {
      if (!modules.get(y, x)) { x += 1; continue }
      const start = x
      while (x < modules.size && modules.get(y, x)) x += 1
      runs.push([start, y, x - start])
    }
  }
  return { size: modules.size, runs }
}

