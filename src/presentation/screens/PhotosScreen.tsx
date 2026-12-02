import React from 'react'
import { FlatList, Image, Pressable, View, useWindowDimensions } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTheme } from '../design/theme'
import { radius, space } from '../design/tokens'
import { Screen } from '../ui/Screen'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Icon } from '../ui/Icon'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

const COLS = 3
const GAP = 4

export function MomentsScreen() {
  const { c } = useTheme()
  const { container, child } = useApp()
  const navigation = useNavigation()
  const { width } = useWindowDimensions()
  const state = useAsync(() => (child ? container.listPhotos.execute(child.id) : Promise.resolve([])), [container, child?.id])
  const tile = (width - GAP * (COLS - 1)) / COLS

  return (
    <Screen plain onBack={() => navigation.goBack()} title="Moments">
    <FlatList
      style={{ flex: 1, backgroundColor: c.bg }}
      contentInsetAdjustmentBehavior="automatic"
      data={state.data ?? []}
      numColumns={COLS}
      keyExtractor={(p) => p.id}
      columnWrapperStyle={{ gap: GAP }}
      ItemSeparatorComponent={() => <View style={{ height: GAP }} />}
      onRefresh={state.refresh}
      refreshing={state.refreshing}
      ListHeaderComponent={
        <View style={{ padding: space[4], gap: space[3] }}>
          <Text variant="subhead" color="muted">These are the photos the nursery holds of {child?.firstName ?? 'your child'}. Only you can see them.</Text>
        </View>
      }
      ListEmptyComponent={state.loading ? <Loading label="Loading photos" /> : state.error ? <ErrorState message={state.error} onRetry={state.reload} /> : <Empty icon="images" title="No photos yet" body="Photos of your child kept by the nursery will show here." />}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityLabel={item.caption ?? 'Photo'}
          onPress={() => navigation.navigate('Viewer', { photoId: item.id })}
          style={{ width: tile, height: tile, backgroundColor: item.tone, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm / 3 }}
        >
          {item.thumbnailUrl.startsWith('http') ? <Image source={{ uri: item.thumbnailUrl }} accessibilityIgnoresInvertColors style={{ width: tile, height: tile, borderRadius: radius.sm / 3 }} /> : <Icon name={item.kind === 'video' ? 'circle-play' : 'image'} size={28} color="onBrand" />}
        </Pressable>
      )}
    />
    </Screen>
  )
}
