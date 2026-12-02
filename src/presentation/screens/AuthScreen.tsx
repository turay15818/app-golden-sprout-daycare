import React, { useRef, useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { BiometricKind } from '../../domain/identity/Session'
import { useTheme } from '../design/theme'
import { fonts, radius, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { Mark } from '../ui/Mark'
import { Rings } from '../ui/Rings'
import { Text } from '../ui/Text'

const TEAL = '#0F6E73'
type Step = 'signin' | 'forgot' | 'setup'

/** "k7qm3xpd" -> "K7QM-3XPD" as the parent types it. */
const formatCode = (t: string) => { const v = t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); return v.length > 4 ? `${v.slice(0, 4)}-${v.slice(4)}` : v }

function Field({ label, value, onChangeText, error, secure, ...rest }: { label: string; value: string; onChangeText: (t: string) => void; error?: boolean; secure?: boolean } & Pick<React.ComponentProps<typeof TextInput>, 'keyboardType' | 'autoComplete' | 'textContentType' | 'autoCapitalize' | 'returnKeyType' | 'onSubmitEditing' | 'maxLength' | 'placeholder'>) {
  const { c } = useTheme()
  const [shown, setShown] = useState(false)
  return (
    <View style={{ gap: 6 }}>
      <Text variant="footnote" color="muted" weight="600">{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 56, borderRadius: radius.md, backgroundColor: c.surface, borderWidth: 1, borderColor: error ? c.berry : c.line }}>
        <TextInput value={value} onChangeText={onChangeText} secureTextEntry={secure && !shown} autoCorrect={false} placeholderTextColor={c.faint} accessibilityLabel={label} {...rest}
          style={{ flex: 1, minWidth: 0, height: '100%', paddingHorizontal: space[4], color: c.ink, fontSize: 17, fontFamily: fonts.display }} />
        {secure ? (
          <Pressable accessibilityRole="button" accessibilityLabel={shown ? 'Hide password' : 'Show password'} onPress={() => setShown((s) => !s)} hitSlop={8} style={{ paddingHorizontal: space[4], height: '100%', justifyContent: 'center' }}>
            <Text variant="subhead" color="brand" weight="600">{shown ? 'Hide' : 'Show'}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  )
}

export function AuthScreen() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const { container, signedIn } = useApp()
  const [step, setStep] = useState<Step>('signin')
  const [reason, setReason] = useState<'invite' | 'reset'>('invite')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const passRef = useRef<React.ElementRef<typeof TextInput>>(null)

  const go = (s: Step, r = reason) => { setStep(s); setReason(r); setError(null); setPassword(''); setAgain(''); setCode('') }

  const askBiometric = async (kind: BiometricKind) => {
    const label = kind === 'face' ? 'Face ID' : 'your fingerprint'
    const yes = await new Promise<boolean>((done) => Alert.alert(`Use ${label} next time?`, 'Your child’s day, photos and fees stay private if the phone is borrowed or lost. You can change this in Sign-in and security.', [
      { text: 'Not now', style: 'cancel', onPress: () => done(false) }, { text: 'Turn on', onPress: () => done(true) }]))
    if (yes) await container.account.setBiometric(true); else await container.account.skipBiometric()
  }
  const finish = async (pw = password) => {
    setBusy(true); setError(null)
    const r = await container.signIn.signIn(email, pw)
    if (!r.ok) { setBusy(false); setError(r.error.message); return }
    const kind = await container.signIn.offerBiometric()
    if (kind !== 'none') await askBiometric(kind)
    setBusy(false)
    signedIn(r.value)
  }
  const sendCode = async () => {
    setBusy(true); setError(null)
    const r = await container.signIn.forgot(email)
    setBusy(false)
    if (!r.ok) { setError(r.error.message); return }
    setInfo(`If ${email.trim()} has an app account, a code is on its way. It works for an hour.`)
    go('setup', 'reset')
  }
  const createPassword = async () => {
    setBusy(true); setError(null)
    const r = await container.signIn.setPassword(email, code, password, again)
    setBusy(false)
    if (!r.ok) { setError(r.error.message); return }
    setInfo(null)
    await finish(password) // the new password signs them straight in
  }

  const title = step === 'signin' ? 'Welcome back' : step === 'forgot' ? 'Forgot your password?' : reason === 'invite' ? 'Set up your account' : 'Choose a new password'
  const lead = step === 'signin' ? 'Sign in with the email address the nursery has for you.'
    : step === 'forgot' ? 'Enter your email and we will send a code to set a new password.'
    : reason === 'invite' ? 'Use the code from your invite email, then choose a password of your own.' : 'Enter the code we emailed you, then choose a new password.'

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: TEAL }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }} bounces={false}>
        <View style={{ minHeight: 170, justifyContent: 'flex-end', alignItems: 'center', paddingTop: insets.top + space[4], paddingBottom: space[8], overflow: 'hidden' }}>
          <Rings width={width} height={420} cy={440} />
          <Mark size={64} />
          <Text variant="title1" style={{ color: '#fff', fontFamily: fonts.displayBold, marginTop: space[3] }}>Golden Sprout</Text>
          <Text variant="subhead" style={{ color: 'rgba(255,255,255,0.8)' }}>Daycare, in your pocket</Text>
        </View>

        <View style={{ flex: 1, backgroundColor: c.bg, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: space[6], paddingTop: space[8], paddingBottom: Math.max(insets.bottom, 16) + space[2], gap: space[5] }}>
          <View style={{ gap: space[2] }}>
            <Text variant="title1" accessibilityRole="header">{title}</Text>
            <Text variant="body" color="muted">{lead}</Text>
          </View>

          {info && step === 'setup' ? <Text variant="footnote" color="brand">{info}</Text> : null}

          <View style={{ gap: space[4] }}>
            <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="username" returnKeyType={step === 'signin' ? 'next' : 'go'}
              onSubmitEditing={step === 'signin' ? () => passRef.current?.focus() : step === 'forgot' ? sendCode : undefined} error={!!error && step !== 'signin'} />
            {step === 'signin' ? (
              <Field label="Password" value={password} onChangeText={setPassword} secure autoCapitalize="none" autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={() => void finish()} error={!!error} />
            ) : null}
            {step === 'setup' ? (
              <>
                <Field label="Code from the email" value={code} onChangeText={(t) => setCode(formatCode(t))} autoCapitalize="characters" maxLength={9} placeholder="K7QM-3XPD" textContentType="oneTimeCode" error={!!error} />
                <Field label="New password" value={password} onChangeText={setPassword} secure autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" error={!!error} />
                <Field label="New password again" value={again} onChangeText={setAgain} secure autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={() => void createPassword()} error={!!error} />
                <Text variant="footnote" color="muted">At least 10 characters. Do not use your email address.</Text>
              </>
            ) : null}
          </View>

          {error ? <View accessibilityRole="alert" accessibilityLiveRegion="polite"><Text variant="footnote" color="berry">{error}</Text></View> : null}

          <View style={{ gap: space[2] }}>
            <Button label={step === 'signin' ? 'Sign in' : step === 'forgot' ? 'Send my code' : reason === 'invite' ? 'Create password and sign in' : 'Save password and sign in'} loading={busy}
              onPress={() => void (step === 'signin' ? finish() : step === 'forgot' ? sendCode() : createPassword())} />
            {step === 'signin' ? (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Button label="Forgot password?" variant="plain" full={false} onPress={() => go('forgot')} />
                <Button label="I have an invite code" variant="plain" full={false} onPress={() => go('setup', 'invite')} />
              </View>
            ) : (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Button label="Back to sign in" variant="plain" full={false} onPress={() => { setInfo(null); go('signin') }} />
                {step === 'setup' ? <Button label="Send a new code" variant="plain" full={false} onPress={() => { setInfo(null); go('forgot') }} /> : null}
              </View>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: space[2] }}>
              <Icon name="lock" size={14} color="faint" />
              <Text variant="footnote" color="faint">Parents and school staff sign in here. Parents need an invite from the nursery.</Text>
            </View>
            {__DEV__ ? <Text variant="caption" color="faint" align="center">Demo mode (config.demo): any email, password demo-password-1.</Text> : null}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
