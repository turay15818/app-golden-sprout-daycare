import React from 'react'
import { StyleSheet } from 'react-native'
import Svg, { Circle } from 'react-native-svg'

// Concentric "sunrise" rings, the app's one decorative motif. Purely decorative, hidden from screen readers.
export function Rings({ width, height, cx, cy, scale = 1, opacity = 1 }: { width: number; height: number; cx?: number; cy?: number; scale?: number; opacity?: number }) {
  const x = cx ?? width / 2
  const y = cy ?? height
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no">
      {[150, 230, 310, 390, 470].map((r, i) => (
        <Circle key={r} cx={x} cy={y} r={r * scale} stroke="#fff" strokeOpacity={[0.12, 0.09, 0.07, 0.05, 0.035][i] * opacity} strokeWidth={1.5} fill="none" />
      ))}
      <Circle cx={x} cy={y} r={110 * scale} fill="#F7C75D" fillOpacity={0.12 * opacity} />
    </Svg>
  )
}
