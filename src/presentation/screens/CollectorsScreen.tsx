import React from 'react'
import { View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { space } from '../design/tokens'
import { Avatar } from '../ui/Avatar'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Screen } from '../ui/Screen'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

export function CollectorsScreen() {
  const navigation = useNavigation()
  const { container, child } = useApp()
  const state = useAsync(() => (child ? container.listCollectors.execute(child.id) : Promise.resolve([])), [container, child?.id])
  return (
    <Screen onBack={() => navigation.goBack()} title="Who can collect">
      <Text variant="subhead" color="muted">Staff only hand {child?.firstName ?? 'your child'} to the adults below. To add or remove someone, please ask the office.</Text>
      {state.loading ? <Loading /> : null}
      {state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : null}
      {state.data && state.data.length === 0 ? <Empty icon="shield-check" title="No one listed" body="Ask the office to add an approved collector." /> : null}
      {state.data?.map((p) => (
        <Card key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
          <Avatar label={p.name.split(/\s+/).filter((w) => /^\p{L}/u.test(w)).map((w) => w[0]).slice(0, 2).join('')} tone="sunSoft" />
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="headline">{p.name}</Text>
            <Text variant="footnote" color="muted">{p.relationship} · {p.phone}</Text>
            {p.photoOnFile === undefined ? null : <Chip tone={p.photoOnFile ? 'leaf' : 'sun'} icon={p.photoOnFile ? 'check' : 'camera'} label={p.photoOnFile ? 'Photo on file' : 'Photo needed'} />}
          </View>
        </Card>
      ))}
    </Screen>
  )
}
