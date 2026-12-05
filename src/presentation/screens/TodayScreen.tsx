import React from 'react'
import { Pressable, ScrollView, View, Image } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { ageLabel, fullName } from '../../domain/child/Child'
import { awaitingReply } from '../../domain/calendar/CalendarEvent'
import type { TodayView } from '../../application/useCases'
import { useTheme } from '../design/theme'
import { fonts, radius, shadow, space } from '../design/tokens'
import { ChildSwitcher } from '../components/ChildSwitcher'
import { NapRing } from '../components/NapRing'
import { clockTime, duration, greeting, longDate } from '../format/format'
import { eventLook, eventTime } from '../mappers/events'
import { describeEntry, summarise } from '../mappers/sheet'
import { useApp } from '../state/AppState'
import { useAsync } from '../state/useAsync'
import { Card } from '../ui/Card'
import { Chip } from '../ui/Chip'
import { Icon, type IconName } from '../ui/Icon'
import { Badge } from '../ui/Pill'
import { Rings } from '../ui/Rings'
import { IconButton, Screen, Section } from '../ui/Screen'
import { Empty, ErrorState, Loading } from '../ui/States'
import { Text } from '../ui/Text'

const moodLabel = { happy: 'Happy', calm: 'Calm', tired: 'A bit tired', unsettled: 'Unsettled' } as const
const DAY = 86_400_000

export function TodayScreen() {
  const { container, child, session } = useApp()
  const { c } = useTheme()
  const navigation = useNavigation()
  const now = container.clock.now()
  const today = useAsync(() => (child ? container.getToday.execute(child.id) : Promise.resolve(null)), [container, child?.id])
  const events = useAsync(() => (child ? container.listEvents.execute(child.id, now, new Date(now.getTime() + 30 * DAY)) : Promise.resolve([])), [container, child?.id])
  const photos = useAsync(() => (child ? container.listPhotos.execute(child.id) : Promise.resolve([])), [container, child?.id])
  const health = useAsync(() => (child ? container.getHealth.execute(child) : Promise.resolve(null)), [container, child?.id])
  const attention = health.data?.attention ?? 0
  const nursery = useAsync(() => container.nurseryProfile(), [container])
  const first = session?.guardian.name.split(' ')[0] ?? ''
  const pending = (events.data ?? []).filter((e) => awaitingReply(e, now))
  const next = (events.data ?? []).find((e) => e.end.getTime() >= now.getTime() && !e.needsReply) ?? null

  const unread = useAsync(() => container.alerts.unread(), [container, child?.id])
  const refresh = () => { unread.refresh(); today.refresh(); events.refresh(); photos.refresh(); health.refresh() }
  const actions: ReadonlyArray<{ icon: IconName; label: string; tone: 'brand' | 'sun' | 'berry' | 'leaf'; go: () => void }> = child ? [
    { icon: 'qr-code', label: 'Pickup pass', tone: 'brand', go: () => navigation.navigate('PickupPass') },
    { icon: 'stethoscope', label: 'Health', tone: 'leaf', go: () => navigation.navigate('Health') },
    { icon: 'book-heart', label: `${child.firstName}'s story`, tone: 'berry', go: () => navigation.navigate('Story') },
    { icon: 'salad', label: 'Meals and naps', tone: 'sun', go: () => navigation.navigate('Insights') },
  ] : []

  return (
    <Screen tab title={nursery.data?.name ?? 'Today'} eyebrow="Today" right={<View><IconButton icon="bell" label={(unread.data ?? 0) > 0 ? `${unread.data} new alerts` : 'Alerts'} onPress={() => navigation.navigate('Alerts')} />{(unread.data ?? 0) > 0 ? <View pointerEvents="none" style={{ position: 'absolute', top: 2, right: 2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.berry, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Text variant="caption" style={{ color: '#fff', fontSize: 11, lineHeight: 14 }}>{unread.data}</Text></View> : null}</View>} refreshing={today.refreshing} onRefresh={refresh} gap={space[5]}>
      <View style={{ gap: space[1] }}>
        <Text variant="footnote" color="muted" weight="600" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>{longDate(now)}</Text>
        <Text variant="title1" accessibilityRole="header">{greeting(now)}{first ? `, ${first}` : ''}</Text>
      </View>
      <ChildSwitcher />

      {today.loading && !today.data ? <Loading label="Loading today" /> : null}
      {today.error ? <ErrorState message={today.error} onRetry={today.reload} /> : null}

      {pending.length > 0 ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`${pending.length} ${pending.length === 1 ? 'event needs' : 'events need'} your reply`} onPress={() => navigation.navigate('Event', { eventId: pending[0].id })}>
          <PendingBanner count={pending.length} title={pending[0].title} />
        </Pressable>
      ) : null}

      {attention > 0 ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`${attention} health and safety items need you`} onPress={() => navigation.navigate('Health')}>
          <HealthBanner count={attention} fever={!!health.data?.fever} />
        </Pressable>
      ) : null}

      {child && today.data ? (
        <>
          <Hero view={today.data} childName={fullName(child)} first={child.firstName} room={child.room.name} age={ageLabel(child, now)} />

          <View style={{ flexDirection: 'row', gap: space[3] }} accessibilityRole="toolbar">
            {actions.map((a) => (
              <Pressable key={a.label} accessibilityRole="button" accessibilityLabel={a.label} onPress={a.go} style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: space[2], opacity: pressed ? 0.7 : 1 })}>
                <View>
                  <Badge icon={a.icon} tone={a.tone} size={60} />
                  {a.icon === 'stethoscope' && attention > 0 ? <View accessibilityLabel={`${attention} to review`} style={{ position: 'absolute', top: -4, right: -4, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: '#B8405E', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, borderWidth: 2, borderColor: '#fff' }}><Text variant="caption" weight="700" style={{ color: '#fff' }}>{attention}</Text></View> : null}
                </View>
                <Text variant="caption" weight="600" align="center" lines={2}>{a.label}</Text>
              </Pressable>
            ))}
          </View>

          {next ? (
            <Section title="Coming up" action={<Pressable accessibilityRole="button" onPress={() => navigation.navigate('Tabs', { screen: 'CalendarTab' })}><Text variant="subhead" color="brand" weight="600">Calendar</Text></Pressable>}>
              <Pressable accessibilityRole="button" accessibilityLabel={`${next.title}, ${eventTime(next)}`} onPress={() => navigation.navigate('Event', { eventId: next.id })}>
                <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[4] }}>
                  <DateBlock date={next.start} tone={eventLook[next.kind].tone} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="headline" lines={2}>{next.title}</Text>
                    <Text variant="footnote" color="muted">{eventTime(next)}{next.where ? ` · ${next.where}` : ''}</Text>
                  </View>
                  <Icon name="chevron-right" size={20} color="faint" />
                </Card>
              </Pressable>
            </Section>
          ) : null}

          <Stats view={today.data} now={now} />

          {photos.data && photos.data.length > 0 ? (
            <Section title="Moments" action={<Pressable accessibilityRole="button" onPress={() => navigation.navigate('Moments')}><Text variant="subhead" color="brand" weight="600">See all</Text></Pressable>}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[2] }} style={{ marginHorizontal: -space[4] }} contentInset={{ left: space[4], right: space[4] }}>
                <View style={{ width: space[2] }} />
                {photos.data.slice(0, 8).map((p) => (
                  <Pressable key={p.id} accessibilityRole="imagebutton" accessibilityLabel={p.caption ?? 'Photo'} onPress={() => navigation.navigate('Viewer', { photoId: p.id })}
                    style={{ width: 112, height: 144, borderRadius: radius.md, backgroundColor: p.tone, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    {p.thumbnailUrl.startsWith('http') ? <Image source={{ uri: p.thumbnailUrl }} accessibilityIgnoresInvertColors style={{ width: 112, height: 144 }} /> : <Icon name={p.kind === 'video' ? 'circle-play' : 'image'} size={26} color="#fff" />}
                  </Pressable>
                ))}
                <View style={{ width: space[2] }} />
              </ScrollView>
            </Section>
          ) : null}

          <Section title="Today so far">
            {today.data.sheet && today.data.sheet.entries.length > 0 ? (
              <Card padded={false}>
                {[...today.data.sheet.entries].reverse().map((e, i, all) => {
                  const v = describeEntry(e, all.length - 1 - i, now)
                  return <TimelineRow key={v.key} view={v} last={i === all.length - 1} />
                })}
              </Card>
            ) : (
              <Card><Empty icon="sunrise" title="Nothing yet" body={`${child.firstName}'s day will appear here as soon as the room team adds the first update.`} /></Card>
            )}
          </Section>
        </>
      ) : null}
    </Screen>
  )
}

function HealthBanner({ count, fever }: { count: number; fever: boolean }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.md, backgroundColor: c.berrySoft, borderWidth: 1, borderColor: c.berry }}>
      <Icon name={fever ? 'thermometer' : 'shield-alert'} size={22} color="berry" />
      <View style={{ flex: 1 }}>
        <Text variant="subhead" weight="700" style={{ color: c.berry }}>{fever ? 'Fever at arrival' : `${count} health ${count === 1 ? 'item needs' : 'items need'} you`}</Text>
        <Text variant="footnote" style={{ color: c.ink }}>Open Health and safety to read, sign or confirm.</Text>
      </View>
      <Icon name="chevron-right" size={20} color="faint" />
    </View>
  )
}

function PendingBanner({ count, title }: { count: number; title: string }) {
  const { c } = useTheme()
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[3], backgroundColor: c.sunSoft, borderRadius: radius.md, padding: space[4], borderWidth: 1, borderColor: c.sun }}>
      <Icon name="bell" size={22} color="ink" />
      <View style={{ flex: 1 }}>
        <Text variant="subhead" weight="700" style={{ color: c.ink }}>{count === 1 ? 'Needs your reply' : `${count} things need your reply`}</Text>
        <Text variant="footnote" lines={1} style={{ color: c.ink, opacity: 0.8 }}>{title}</Text>
      </View>
      <Icon name="chevron-right" size={20} color="ink" />
    </View>
  )
}

export function DateBlock({ date, tone }: { date: Date; tone: 'brand' | 'sun' | 'berry' | 'leaf' | 'neutral' }) {
  const { c } = useTheme()
  const bg = { brand: c.brandTint, sun: c.sunSoft, berry: c.berrySoft, leaf: c.leafSoft, neutral: c.surface2 }[tone]
  return (
    <View accessibilityElementsHidden style={{ width: 56, height: 62, borderRadius: radius.sm, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text variant="caption" weight="700" color="muted" style={{ textTransform: 'uppercase' }}>{date.toLocaleDateString('en-GB', { month: 'short' })}</Text>
      <Text variant="title2" style={{ fontVariant: ['tabular-nums'] }}>{date.getDate()}</Text>
    </View>
  )
}

function Hero({ view, first, childName, room, age }: { view: TodayView; first: string; childName: string; room: string; age: string }) {
  const { c, scheme } = useTheme()
  const bg = scheme === 'dark' ? c.surface2 : c.brand
  const fg = scheme === 'dark' ? c.ink : c.onBrand
  const sub = scheme === 'dark' ? c.muted : 'rgba(255,255,255,0.8)'
  const arrival = view.sheet?.entries.find((e) => e.kind === 'arrival')
  const departure = view.sheet?.entries.find((e) => e.kind === 'departure')
  const headline = view.status === 'napping' ? `${first} is napping` : view.status === 'in' ? `${first} is here` : view.status === 'left' ? `${first} has gone home` : `${first} hasn't arrived yet`
  const detail = view.status === 'left' && departure && departure.kind === 'departure' ? `Collected by ${departure.collectedBy} at ${clockTime(departure.at)}` : arrival ? `In the ${room} since ${clockTime(arrival.at)}` : `Expected in the ${room} today`
  return (
    <View accessible accessibilityLabel={`${headline}. ${detail}.`} style={[{ backgroundColor: bg, borderRadius: radius.lg, padding: space[5], gap: space[4], overflow: 'hidden', borderWidth: scheme === 'dark' ? 1 : 0, borderColor: c.line }, scheme === 'dark' ? null : shadow.float]}>
      <Rings width={420} height={260} cx={300} cy={250} scale={0.5} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[4] }}>
        <View style={{ flex: 1, gap: space[1] }}>
          <Text variant="footnote" style={{ color: sub }}>{childName} · {age}</Text>
          <Text variant="title1" style={{ color: fg, fontFamily: fonts.displayBold }}>{headline}</Text>
          <Text variant="subhead" style={{ color: sub }}>{detail}</Text>
        </View>
        {view.nap ? <NapRing progress={view.nap.minutes / view.nap.expectedMinutes} track={scheme === 'dark' ? c.surface3 : 'rgba(255,255,255,0.22)'} fill={c.sun} /> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        {view.mood ? <Chip tone="sun" icon="sparkles" label={moodLabel[view.mood]} /> : null}
        {view.nap ? <Chip tone="neutral" icon="clock" label={`${duration(view.nap.minutes)} asleep`} /> : null}
        {view.sheet ? <Chip tone="neutral" icon="refresh-cw" label={`Updated ${clockTime(view.sheet.updatedAt)}`} /> : null}
      </View>
    </View>
  )
}

function Stats({ view, now }: { view: TodayView; now: Date }) {
  const s = summarise(view.sheet, now)
  const items = [
    { icon: 'utensils' as const, label: 'Meals', value: String(s.meals) },
    { icon: 'moon' as const, label: 'Sleep', value: s.sleepMinutes ? duration(s.sleepMinutes) : '0' },
    { icon: 'baby' as const, label: 'Nappies', value: String(s.nappies) },
  ]
  return (
    <View style={{ flexDirection: 'row', gap: space[3] }}>
      {items.map((it) => (
        <Card key={it.label} style={{ flex: 1, padding: space[3] }}>
          <View accessible accessibilityLabel={`${it.label} ${it.value}`} style={{ gap: space[1] }}>
            <Icon name={it.icon} size={20} color="brand" />
            <Text variant="title3" lines={1} style={{ fontVariant: ['tabular-nums'] }}>{it.value}</Text>
            <Text variant="caption" color="muted">{it.label}</Text>
          </View>
        </Card>
      ))}
    </View>
  )
}

function TimelineRow({ view, last }: { view: ReturnType<typeof describeEntry>; last: boolean }) {
  const { c } = useTheme()
  const tint = { brand: c.brandTint, sun: c.sunSoft, leaf: c.leafSoft, berry: c.berrySoft, neutral: c.surface2 }[view.tone]
  const ink = { brand: 'brand', sun: 'ink', leaf: 'leaf', berry: 'berry', neutral: 'muted' }[view.tone] as 'brand' | 'ink' | 'leaf' | 'berry' | 'muted'
  return (
    <View accessible accessibilityLabel={`${view.time}. ${view.title}${view.detail ? `. ${view.detail}` : ''}`} style={{ flexDirection: 'row', gap: space[3], padding: space[4], borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
      <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}><Icon name={view.icon} size={20} color={ink} /></View>
      <View style={{ flex: 1 }}>
        <Text variant="body" weight="600">{view.title}</Text>
        {view.detail ? <Text variant="subhead" color="muted">{view.detail}</Text> : null}
      </View>
      <Text variant="footnote" color="muted" style={{ fontVariant: ['tabular-nums'] }}>{view.time}</Text>
    </View>
  )
}
