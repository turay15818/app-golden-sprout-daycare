import React, { useMemo, useRef } from 'react'
import { FlatList, Image, Pressable, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native'
import type { RootParams } from '../../app/routes'
import { relativeDay, clockTime } from '../format/format'
import { space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Icon } from '../ui/Icon'
import { Loading } from '../ui/States'
import { Text } from '../ui/Text'

// Full-screen cover: immersive by design, so it ignores the tab bar and uses a black stage in both themes.
export function PhotoViewerScreen() {
  const { params } = useRoute<RouteProp<RootParams, 'Viewer'>>()
  const navigation = useNavigation()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const { container, child } = useApp()
  const now = container.clock.now()
  const state = useAsync(() => (child ? container.listPhotos.execute(child.id) : Promise.resolve([])), [container, child?.id])
  const list = state.data ?? []
  const start = useMemo(() => Math.max(0, list.findIndex((p) => p.id === params.photoId)), [list, params.photoId])
  const ref = useRef<FlatList>(null)

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {state.loading ? <Loading /> : (
        <FlatList
          ref={ref}
          data={list}
          horizontal
          pagingEnabled
          initialScrollIndex={start}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          keyExtractor={(p) => p.id}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={{ width, height, backgroundColor: item.tone, alignItems: 'center', justifyContent: 'center' }}>
              {item.url.startsWith('http') ? <Image source={{ uri: item.url }} resizeMode="contain" accessibilityIgnoresInvertColors style={{ position: 'absolute', width, height }} /> : <Icon name={item.kind === 'video' ? 'circle-play' : 'image'} size={64} color="onBrand" />}
              <View style={{ position: 'absolute', left: space[5], right: space[5], bottom: insets.bottom + space[6], gap: 2 }}>
                {item.caption ? <Text variant="title3" style={{ color: '#fff' }}>{item.caption}</Text> : null}
                <Text variant="footnote" style={{ color: 'rgba(255,255,255,0.8)' }}>{relativeDay(item.takenAt, now)} · {clockTime(item.takenAt)}</Text>
              </View>
            </View>
          )}
        />
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => navigation.goBack()}
        style={{ position: 'absolute', top: insets.top + space[2], right: space[4], width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="x" size={24} color="onBrand" />
      </Pressable>
    </View>
  )
}
