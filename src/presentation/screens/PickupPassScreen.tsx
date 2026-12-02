import React, { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTheme } from '../design/theme'
import { fonts, radius, shadow, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Icon } from '../ui/Icon'
import { QrCode } from '../ui/QrCode'
import { Screen } from '../ui/Screen'
import { ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

export function PickupPassScreen() {
  const { c } = useTheme()
  const navigation = useNavigation()
  const { container, child, session } = useApp()
  const state = useAsync(() => (child && session ? container.getPickupPass.execute(child.id, session.guardian.id) : Promise.resolve(null)), [container, child?.id, session?.guardian.id])
  const [left, setLeft] = useState(0)
  const pass = state.data

  useEffect(() => {
    if (!pass) return
    const tick = () => setLeft(Math.max(0, Math.round((pass.expiresAt.getTime() - Date.now()) / 1000)))
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [pass])

  const expired = !!pass && left === 0
  const mm = String(Math.floor(left / 60)).padStart(1, '0')
  const ss = String(left % 60).padStart(2, '0')

  return (
    <Screen onBack={() => navigation.goBack()} title="Pickup pass" gap={space[5]}>
      {state.loading ? <Loading label="Making your pass" /> : null}
      {state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : null}
      {pass && child ? (
        <>
          <View style={[{ backgroundColor: '#FFFFFF', borderRadius: radius.lg, padding: space[6], alignItems: 'center', gap: space[4], borderWidth: 1, borderColor: c.line }, shadow.float]}>
            <Text variant="footnote" weight="700" style={{ color: '#635B6E', letterSpacing: 1.4, textTransform: 'uppercase' }}>Collecting {child.firstName}</Text>
            <View style={{ opacity: expired ? 0.12 : 1 }}><QrCode value={pass.payload} size={236} /></View>
            {expired ? (
              <View style={{ position: 'absolute', top: 130, alignItems: 'center', gap: 6 }}>
                <Icon name="clock" size={32} color="#17131D" />
                <Text variant="headline" style={{ color: '#17131D' }}>This pass has expired</Text>
              </View>
            ) : null}
            <Text variant="title1" style={{ color: '#17131D', fontFamily: fonts.displayBold, letterSpacing: 6 }}>{pass.shortCode}</Text>
            <Text variant="subhead" style={{ color: expired ? '#B8405E' : '#635B6E', fontVariant: ['tabular-nums'] }}>{expired ? 'Make a new pass' : `Valid for ${mm}:${ss}`}</Text>
          </View>
          <Button label="Make a new pass" variant={expired ? 'primary' : 'tonal'} icon="refresh-cw" onPress={state.reload} />
          <Card style={{ gap: space[3] }}>
            <Row icon="shield-check" text="Show this code at the door. Staff check it against the list of people who may collect." />
            <Row icon="users" text="Someone else collecting? Ask the office to add them. They will get their own code." />
          </Card>
        </>
      ) : null}
    </Screen>
  )
}

function Row({ icon, text }: { icon: 'shield-check' | 'users'; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'flex-start' }}>
      <Icon name={icon} size={20} color="brand" />
      <Text variant="subhead" color="muted" style={{ flex: 1 }}>{text}</Text>
    </View>
  )
}
