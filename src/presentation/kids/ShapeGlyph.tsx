import React from 'react'
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg'
import type { Shape } from '../../domain/learning/Learning'

// Flat, friendly shapes drawn in one 100 x 100 box, so every shape has the same visual weight.
export function ShapeGlyph({ shape, hex, size = 96 }: { shape: Shape; hex: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no">
      {shape === 'circle' ? <Circle cx={50} cy={50} r={40} fill={hex} /> : null}
      {shape === 'square' ? <Rect x={12} y={12} width={76} height={76} rx={12} fill={hex} /> : null}
      {shape === 'triangle' ? <Path d="M50 10 L92 86 H8 Z" fill={hex} stroke={hex} strokeWidth={8} strokeLinejoin="round" /> : null}
      {shape === 'star' ? <Polygon points="50,8 61,38 93,38 67,57 77,90 50,70 23,90 33,57 7,38 39,38" fill={hex} stroke={hex} strokeWidth={5} strokeLinejoin="round" /> : null}
      {shape === 'heart' ? <Path d="M50 88 C10 58 6 30 26 20 C40 14 50 24 50 32 C50 24 60 14 74 20 C94 30 90 58 50 88 Z" fill={hex} /> : null}
    </Svg>
  )
}
