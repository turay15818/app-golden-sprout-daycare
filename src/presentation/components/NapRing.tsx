import React from 'react'
import { View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { Icon } from '../ui/Icon'

export function NapRing({ progress, size = 88, track, fill }: { progress: number; size?: number; track: string; fill: string }) {
  const stroke = 8
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const p = Math.min(1, Math.max(0, progress))
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={fill} strokeWidth={stroke} strokeLinecap="round" fill="none" strokeDasharray={`${circ * p} ${circ}`} />
      </Svg>
      <Icon name="moon" size={30} color="sun" />
    </View>
  )
}
