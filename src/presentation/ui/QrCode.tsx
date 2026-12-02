import React, { useMemo } from 'react'
import Svg, { Rect } from 'react-native-svg'
import { qrRuns } from './qr'

export function QrCode({ value, size, fg = '#17131D', bg = '#FFFFFF', quiet = 2 }: { value: string; size: number; fg?: string; bg?: string; quiet?: number }) {
  const { size: n, runs } = useMemo(() => qrRuns(value), [value])
  const total = n + quiet * 2
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${total} ${total}`} accessibilityLabel="Pickup QR code">
      <Rect x={0} y={0} width={total} height={total} fill={bg} />
      {runs.map(([x, y, w]) => <Rect key={`${x}-${y}`} x={x + quiet} y={y + quiet} width={w} height={1.04} fill={fg} />)}
    </Svg>
  )
}
