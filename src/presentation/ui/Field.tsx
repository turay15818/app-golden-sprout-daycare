import React from 'react'
import { TextInput, type TextInputProps } from 'react-native'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'

export function Field({ label, multiline, style, ...rest }: TextInputProps & { label: string }) {
  const { c } = useTheme()
  return (
    <TextInput accessibilityLabel={label} placeholderTextColor={c.faint} multiline={multiline} {...rest}
      style={[{ borderRadius: radius.md, backgroundColor: c.surface2, color: c.ink, fontSize: 17, paddingHorizontal: space[4], paddingVertical: 12 }, multiline ? { minHeight: 110, textAlignVertical: 'top' } : null, style]} />
  )
}
