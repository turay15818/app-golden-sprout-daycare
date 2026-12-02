import React, { useRef, useState } from 'react'
import { Animated, FlatList, Pressable, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../design/theme'
import { fonts, radius, space } from '../design/tokens'
import { useApp } from '../state/AppState'
import { Button } from '../ui/Button'
import { Icon, type IconName } from '../ui/Icon'
import { QrCode } from '../ui/QrCode'
import { Rings } from '../ui/Rings'
import { Text } from '../ui/Text'

// Art is drawn in a fixed 300 x 290 box with its own light palette, because it always sits on the teal stage.
const PAPER = '#FFFFFF'
const INK = '#17131D'
const SOFT = '#635B6E'
const TINT = '#E1F0EF'
const TEAL = '#0F6E73'
const SUN = '#F2B134'
const LEAF = '#2F8A5B'

function Paper({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[{ backgroundColor: PAPER, borderRadius: 24, padding: space[4], shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 24, shadowOffset: { width: 0, height: 14 }, elevation: 10 }, style]}>{children}</View>
}
function Dot({ icon, bg = TINT, fg = TEAL, size = 36 }: { icon: IconName; bg?: string; fg?: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2.6, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={size * 0.5} color={fg} /></View>
}
function Mini({ title, sub, icon, bg, fg }: { title: string; sub: string; icon: IconName; bg?: string; fg?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: 7 }}>
      <Dot icon={icon} bg={bg} fg={fg} />
      <View style={{ flex: 1 }}>
        <Text variant="subhead" weight="600" lines={1} style={{ color: INK }}>{title}</Text>
        <Text variant="caption" lines={1} style={{ color: SOFT }}>{sub}</Text>
      </View>
    </View>
  )
}
function Tag({ label, icon, bg = SUN, fg = '#1D1706', style }: { label: string; icon?: IconName; bg?: string; fg?: string; style?: object }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: bg, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } }, style]}>
      {icon ? <Icon name={icon} size={14} color={fg} /> : null}
      <Text variant="footnote" weight="700" style={{ color: fg }}>{label}</Text>
    </View>
  )
}

function ArtDay() {
  return (
    <View style={{ width: 300, height: 290 }}>
      <Paper style={{ position: 'absolute', left: 38, top: 26, width: 230, height: 230, transform: [{ rotate: '7deg' }], opacity: 0.35 }}><View /></Paper>
      <Paper style={{ position: 'absolute', left: 18, top: 18, width: 252 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], marginBottom: 6 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: SUN, alignItems: 'center', justifyContent: 'center' }}><Text variant="headline" style={{ color: '#1D1706' }}>A</Text></View>
          <View style={{ flex: 1 }}>
            <Text variant="headline" style={{ color: INK }}>Aminata</Text>
            <Text variant="caption" style={{ color: SOFT }}>Toddlers · Hawa</Text>
          </View>
        </View>
        <Mini icon="log-in" title="Arrived, all smiles" sub="07:42" />
        <Mini icon="utensils" title="Ate all of her lunch" sub="12:10" bg="#FDF0D2" fg="#1D1706" />
        <Mini icon="moon" title="Fast asleep" sub="1 h 05 min so far" />
      </Paper>
      <Tag label="Napping now" icon="moon" style={{ position: 'absolute', right: 0, top: 0 }} />
      <Tag label="Updated just now" icon="refresh-cw" bg="#fff" fg={TEAL} style={{ position: 'absolute', left: 0, bottom: 14 }} />
    </View>
  )
}

function ArtSafe() {
  return (
    <View style={{ width: 300, height: 290, alignItems: 'center' }}>
      <Paper style={{ marginTop: 8, alignItems: 'center', gap: space[2], width: 216, paddingVertical: space[3] }}>
        <QrCode value="GOLDENSPROUT-DEMO-PICKUP|aminata|482913" size={132} fg={INK} bg={PAPER} quiet={0} />
        <Text variant="headline" style={{ color: INK, fontFamily: fonts.display, letterSpacing: 4 }}>482 913</Text>
        <Text variant="caption" style={{ color: SOFT }}>Valid for 10 minutes</Text>
      </Paper>
      <View style={{ position: 'absolute', right: 14, top: 0, width: 60, height: 60, borderRadius: 20, backgroundColor: LEAF, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '8deg' }], shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } }}>
        <Icon name="shield-check" size={30} color="#fff" />
      </View>
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, gap: 8, alignItems: 'center' }}>
        <Tag label="Mum · approved" icon="check" bg="#fff" fg={LEAF} />
        <Tag label="New collector: needs the door password" icon="lock" />
      </View>
    </View>
  )
}

function ArtPlan() {
  const cells = Array.from({ length: 28 }, (_, i) => i + 1)
  const marks: Record<number, string> = { 6: SUN, 13: TEAL, 17: '#B8405E', 24: LEAF }
  return (
    <View style={{ width: 300, height: 290 }}>
      <Paper style={{ position: 'absolute', left: 14, top: 16, width: 272 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
          <Text variant="headline" style={{ color: INK, fontFamily: fonts.display }}>November</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}><Icon name="chevron-left" size={18} color={SOFT} /><Icon name="chevron-right" size={18} color={SOFT} /></View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((n) => (
            <View key={n} style={{ width: `${100 / 7}%`, height: 30, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: n === 13 ? TEAL : 'transparent' }}>
                <Text variant="caption" weight={n === 13 ? '700' : '500'} style={{ color: n === 13 ? '#fff' : INK }}>{n}</Text>
              </View>
              {marks[n] && n !== 13 ? <View style={{ position: 'absolute', bottom: 0, width: 5, height: 5, borderRadius: 3, backgroundColor: marks[n] }} /> : null}
            </View>
          ))}
        </View>
      </Paper>
      <Paper style={{ position: 'absolute', left: 0, right: 14, bottom: 6, paddingVertical: space[3], flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
        <Dot icon="map-pin" bg="#FDF0D2" fg="#1D1706" size={40} />
        <View style={{ flex: 1 }}>
          <Text variant="subhead" weight="700" lines={1} style={{ color: INK }}>Nature walk, Botanic Garden</Text>
          <Text variant="caption" style={{ color: SOFT }}>Permission needed by Monday</Text>
        </View>
      </Paper>
      <Tag label="1 to reply" icon="bell" style={{ position: 'absolute', right: 0, top: 0 }} />
    </View>
  )
}

function ArtPay() {
  return (
    <View style={{ width: 300, height: 290, alignItems: 'center' }}>
      <Paper style={{ marginTop: 6, width: 236, transform: [{ rotate: '-4deg' }], paddingTop: 0, overflow: 'hidden' }}>
        <View style={{ marginHorizontal: -space[4], backgroundColor: TEAL, paddingHorizontal: space[4], paddingVertical: 12, marginBottom: 12 }}>
          <Text variant="caption" style={{ color: 'rgba(255,255,255,0.8)', letterSpacing: 1.5 }}>OFFICIAL RECEIPT</Text>
          <Text variant="headline" style={{ color: '#fff' }}>RCT-0442</Text>
        </View>
        {[['Toddlers, five days', 'Le 2,400'], ['Lunch and snacks', 'Le 350']].map(([a, b]) => (
          <View key={a} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: '#E2EBEA' }}>
            <Text variant="caption" style={{ color: SOFT }}>{a}</Text><Text variant="caption" weight="600" style={{ color: INK }}>{b}</Text>
          </View>
        ))}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          <View style={{ borderWidth: 3, borderColor: LEAF, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 1, transform: [{ rotate: '-8deg' }] }}>
            <Text variant="headline" style={{ color: LEAF, fontFamily: fonts.displayBold, letterSpacing: 3 }}>PAID</Text>
          </View>
          <Text variant="headline" style={{ color: LEAF, fontFamily: fonts.display }}>Le 1,000</Text>
        </View>
      </Paper>
      <Tag label="Orange Money" icon="smartphone" style={{ position: 'absolute', left: 0, bottom: 20 }} />
      <Tag label="Print or save PDF" icon="printer" bg="#fff" fg={TEAL} style={{ position: 'absolute', right: 0, bottom: 2 }} />
    </View>
  )
}

const pages: ReadonlyArray<{ key: string; title: string; body: string; Art: () => React.JSX.Element }> = [
  { key: 'day', title: 'Their whole day, as it happens', body: 'Meals, naps, nappies, activities and little wins arrive the moment the room team adds them. No more wondering.', Art: ArtDay },
  { key: 'safe', title: 'Safe pickup, every single time', body: 'Show a pass that changes every few minutes. Staff scan it, and only the adults you approve can take your child home.', Art: ArtSafe },
  { key: 'plan', title: 'Plan the term together', body: 'Trips, photo days, parent chats and closures in one calendar. Reply with a tap, and never miss a permission slip.', Art: ArtPlan },
  { key: 'pay', title: 'Pay easily. Keep every receipt.', body: 'See what is due, pay by mobile money, and get an official receipt you can print or save as a PDF.', Art: ArtPay },
]

export function OnboardingScreen() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const { completeOnboarding } = useApp()
  const [index, setIndex] = useState(0)
  const listRef = useRef<FlatList<(typeof pages)[number]>>(null)
  const x = useRef(new Animated.Value(0)).current
  const last = index === pages.length - 1

  const sheetH = Math.round(height * 0.47)
  const stageH = height - sheetH
  const artScale = Math.min(1, (stageH - insets.top - 70) / 310)
  const next = () => (last ? completeOnboarding() : listRef.current?.scrollToIndex({ index: index + 1, animated: true }))
  const onViewable = useRef<NonNullable<React.ComponentProps<typeof FlatList>['onViewableItemsChanged']>>(({ viewableItems }) => { const i = viewableItems[0]?.index; if (typeof i === 'number') setIndex(i) }).current

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: stageH + 40, backgroundColor: TEAL }}>
        <Rings width={width} height={stageH + 40} cy={stageH + 140} />
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: sheetH, backgroundColor: c.bg, borderTopLeftRadius: 32, borderTopRightRadius: 32 }} />

      <Animated.FlatList
        ref={listRef}
        data={pages}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p) => p.key}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item, index: i }) => {
          const shift = x.interpolate({ inputRange: [(i - 1) * width, i * width, (i + 1) * width], outputRange: [width * 0.28, 0, -width * 0.28] })
          return (
            <View style={{ width, height }}>
              <Animated.View style={{ height: stageH, alignItems: 'center', justifyContent: 'center', paddingTop: insets.top + 44, transform: [{ translateX: shift }] }}>
                <View style={{ transform: [{ scale: artScale }] }}><item.Art /></View>
              </Animated.View>
              <View style={{ paddingHorizontal: space[6], paddingTop: space[6], gap: space[3] }}>
                <Text variant="title1" accessibilityRole="header">{item.title}</Text>
                <Text variant="body" color="muted">{item.body}</Text>
              </View>
            </View>
          )
        }}
      />

      <Pressable accessibilityRole="button" accessibilityLabel="Skip introduction" onPress={completeOnboarding} hitSlop={10}
        style={{ position: 'absolute', right: space[4], top: Math.max(insets.top, 12) + 6, minHeight: 44, paddingHorizontal: space[3], justifyContent: 'center' }}>
        <Text variant="subhead" weight="600" style={{ color: 'rgba(255,255,255,0.9)' }}>Skip</Text>
      </Pressable>

      <View style={{ position: 'absolute', left: space[6], right: space[6], bottom: Math.max(insets.bottom, 16) + 8, gap: space[5] }}>
        <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={`Page ${index + 1} of ${pages.length}`}>
          {pages.map((p, i) => <View key={p.key} style={{ height: 6, width: i === index ? 26 : 6, borderRadius: 3, backgroundColor: i === index ? c.brand : c.surface3 }} />)}
        </View>
        <Button label={last ? 'Get started' : 'Continue'} onPress={next} />
      </View>
    </View>
  )
}
