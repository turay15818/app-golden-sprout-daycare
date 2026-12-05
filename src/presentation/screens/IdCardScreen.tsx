import React, { useEffect, useState } from 'react'
import { Image, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { PhotoSource } from '../../domain/school/School'
import { fullName } from '../../domain/child/Child'
import { radius, space } from '../design/tokens'
import { ChildSwitcher } from '../components/ChildSwitcher'
import { useApp } from '../state/AppState'
import { Card } from '../ui/Card'
import { Icon } from '../ui/Icon'
import { Screen } from '../ui/Screen'
import { Loading } from '../ui/States'
import { Text } from '../ui/Text'

/** The child's school ID card exactly as the front desk printed it. Shown full width so the QR can be scanned at the door. */
export function IdCardScreen() {
  const navigation = useNavigation()
  const { container, child } = useApp()
  const [cards, setCards] = useState<ReadonlyArray<PhotoSource> | null | undefined>(undefined)
  useEffect(() => {
    let live = true
    setCards(undefined)
    if (!child) { setCards(null); return }
    Promise.all([container.cardSource(child.id, 'front'), container.cardSource(child.id, 'back')])
      .then((c) => { if (live) setCards(c.every(Boolean) ? (c as PhotoSource[]) : null) }).catch(() => { if (live) setCards(null) })
    return () => { live = false }
  }, [container, child?.id])

  return (
    <Screen onBack={() => navigation.goBack()} title="ID card" gap={space[4]}>
      <ChildSwitcher />
      {cards === undefined ? <Loading label="Loading the card" /> : null}
      {cards === null ? (
        <Card style={{ alignItems: 'center', gap: space[3], paddingVertical: space[6] }}>
          <Icon name="id-card" size={40} color="muted" />
          <Text variant="headline" align="center">{child ? `${child.firstName}'s card is not ready yet` : 'No card yet'}</Text>
          <Text variant="subhead" color="muted" align="center">The front desk saves it from the portal. Ask them and it will show up here.</Text>
        </Card>
      ) : null}
      {cards ? (
        <>
          <Text variant="subhead" color="muted">{child ? fullName(child) : ''}. Keep this card safe: the QR on it is checked at the door.</Text>
          {cards.map((c, i) => (
            <View key={i} style={{ gap: space[2] }}>
              <Text variant="caption" color="muted" weight="600" style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>{i ? 'Back' : 'Front'}</Text>
              <Image accessibilityLabel={i ? 'ID card, back' : 'ID card, front'} accessibilityIgnoresInvertColors source={{ uri: c.uri, headers: c.headers }} resizeMode="contain" style={{ width: '100%', aspectRatio: 85.6 / 54, borderRadius: radius.sm }} />
            </View>
          ))}
        </>
      ) : null}
    </Screen>
  )
}
