import React, { useEffect, useRef } from 'react'
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { Mark } from './Mark'
import { useTheme } from '../design/theme'
import { fonts } from '../design/tokens'
import { Text } from './Text'

const MIN_VISIBLE_MS = 1100
const FADE_MS = 420

// In-app twin of the native launch screen (same colours, same logo position), so the hand-off from
// iOS's static launch image is seamless. It then holds until the app is ready and fades away.
export function Splash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const { scheme } = useTheme()
  const { width, height } = useWindowDimensions()
  const opacity = useRef(new Animated.Value(1)).current
  const rise = useRef(new Animated.Value(0)).current
  const started = useRef(Date.now()).current

  useEffect(() => {
    Animated.timing(rise, { toValue: 1, duration: 1000, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
  }, [rise])

  useEffect(() => {
    if (!ready) return
    const wait = Math.max(0, MIN_VISIBLE_MS - (Date.now() - started))
    const t = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: FADE_MS, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(({ finished }) => { if (finished) onDone() })
    }, wait)
    return () => clearTimeout(t)
  }, [ready, onDone, opacity, started])

  const bg = scheme === 'dark' ? '#073D41' : '#0F6E73'
  const cx = width / 2
  const k = Math.max(width / 390, (height * 0.6) / 520) // same aspect-fill scale the launch image uses
  const sunLift = rise.interpolate({ inputRange: [0, 1], outputRange: [10, 0] })

  return (
    <Animated.View pointerEvents="auto" accessibilityLabel="Golden Sprout is starting" style={[StyleSheet.absoluteFill, { backgroundColor: bg, opacity }]}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        {[150, 230, 310, 390, 470].map((r, i) => (
          <Circle key={r} cx={cx} cy={height + 40 * k} r={r * k} stroke="#fff" strokeOpacity={[0.1, 0.08, 0.065, 0.05, 0.035][i]} strokeWidth={1.5} fill="none" />
        ))}
        <Circle cx={cx} cy={height + 40 * k} r={110 * k} fill="#F7C75D" fillOpacity={0.1} />
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, top: height * 0.34 - 110, height: 220, alignItems: 'center' }}>
        <Animated.View style={{ transform: [{ translateY: sunLift }] }}><Mark size={220} /></Animated.View>
        <Text variant="largeTitle" style={{ color: '#fff', fontFamily: fonts.displayBold, fontSize: 38, lineHeight: 44, marginTop: 6 }}>Golden Sprout</Text>
        <Text variant="subhead" style={{ color: 'rgba(255,255,255,0.78)', marginTop: 8 }}>Daycare, in your pocket</Text>
      </View>
    </Animated.View>
  )
}

