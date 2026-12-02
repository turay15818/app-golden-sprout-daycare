import React from 'react'
import { SvgXml } from 'react-native-svg'
import { MARK_DARK, MARK_LIGHT } from './logoXml'

/** The Golden Sprout mark (children, tree and book). `surface` is what it sits on: the default 'dark' (the teal brand colour, dark mode) gets the light-silhouette version. */
export function Mark({ size = 64, surface = 'dark' }: { size?: number; surface?: 'light' | 'dark' }) {
  return <SvgXml xml={surface === 'light' ? MARK_LIGHT : MARK_DARK} width={size * (410 / 395)} height={size} accessibilityElementsHidden importantForAccessibility="no" />
}
