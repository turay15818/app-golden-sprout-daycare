import React from 'react'
import { DarkTheme, DefaultTheme, NavigationContainer, type Theme } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useTheme } from '../presentation/design/theme'
import { AbsenceScreen } from '../presentation/screens/AbsenceScreen'
import { AuthScreen } from '../presentation/screens/AuthScreen'
import { CalendarScreen } from '../presentation/screens/CalendarScreen'
import { CollectorsScreen } from '../presentation/screens/CollectorsScreen'
import { AlertsScreen } from '../presentation/screens/AlertsScreen'
import { IdCardScreen } from '../presentation/screens/IdCardScreen'
import { EventScreen } from '../presentation/screens/EventScreen'
import { KidsScreen } from '../presentation/screens/KidsScreen'
import { LearnScreen } from '../presentation/screens/LearnScreen'
import { HealthScreen } from '../presentation/screens/HealthScreen'
import { InsightsScreen } from '../presentation/screens/InsightsScreen'
import { NotificationsScreen } from '../presentation/screens/NotificationsScreen'
import { FeesScreen } from '../presentation/screens/FeesScreen'
import { MoreScreen } from '../presentation/screens/MoreScreen'
import { OnboardingScreen } from '../presentation/screens/OnboardingScreen'
import { PayScreen } from '../presentation/screens/PayScreen'
import { PhotoViewerScreen } from '../presentation/screens/PhotoViewerScreen'
import { MomentsScreen } from '../presentation/screens/PhotosScreen'
import { PickupPassScreen } from '../presentation/screens/PickupPassScreen'
import { ReceiptScreen } from '../presentation/screens/ReceiptScreen'
import { SecurityScreen } from '../presentation/screens/SecurityScreen'
import { StoryScreen } from '../presentation/screens/StoryScreen'
import { ThreadScreen } from '../presentation/screens/ThreadScreen'
import { NewMessageScreen } from '../presentation/screens/NewMessageScreen'
import { ThreadsScreen } from '../presentation/screens/ThreadsScreen'
import { StaffRoster } from '../presentation/staff/StaffRoster'
import { StaffChild } from '../presentation/staff/StaffChildren'
import { StaffFamily } from '../presentation/staff/StaffFees'
import { StaffNewMessage, StaffThread } from '../presentation/staff/StaffMessages'
import { StaffSheet } from '../presentation/staff/StaffSheet'
import { StaffTabs } from '../presentation/staff/StaffTabs'
import { TodayScreen } from '../presentation/screens/TodayScreen'
import { useApp } from '../presentation/state/AppState'
import type { RootParams, TabParams } from './routes'
import { TabBar } from './TabBar'

const Root = createNativeStackNavigator<RootParams>()
const Tabs = createBottomTabNavigator<TabParams>()

function MainTabs() {
  return (
    <Tabs.Navigator tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="TodayTab" component={TodayScreen} />
      <Tabs.Screen name="LearnTab" component={LearnScreen} />
      <Tabs.Screen name="CalendarTab" component={CalendarScreen} />
      <Tabs.Screen name="MessagesTab" component={ThreadsScreen} />
      <Tabs.Screen name="FeesTab" component={FeesScreen} />
      <Tabs.Screen name="MoreTab" component={MoreScreen} />
    </Tabs.Navigator>
  )
}

export function AppNavigation() {
  const { c, scheme } = useTheme()
  const { booting, session, onboarded } = useApp()
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme
  const theme: Theme = { ...base, colors: { ...base.colors, primary: c.brand, background: c.bg, card: c.surface, text: c.ink, border: c.line, notification: c.berry } }

  if (booting) return null // the splash covers this moment
  return (
    <NavigationContainer theme={theme}>
      <Root.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        {session?.audience === 'staff' ? (
          <>
            <Root.Screen name="StaffTabs" component={StaffTabs} />
            <Root.Screen name="StaffRoster" component={StaffRoster} />
            <Root.Screen name="StaffSheet" component={StaffSheet} />
            <Root.Screen name="StaffChild" component={StaffChild} />
            <Root.Screen name="StaffFamily" component={StaffFamily} />
            <Root.Screen name="StaffThread" component={StaffThread} />
            <Root.Screen name="StaffNewMessage" component={StaffNewMessage} />
          </>
        ) : session ? (
          <>
            <Root.Screen name="Tabs" component={MainTabs} />
            <Root.Screen name="Thread" component={ThreadScreen} />
            <Root.Screen name="NewMessage" component={NewMessageScreen} />
            <Root.Screen name="Moments" component={MomentsScreen} />
            <Root.Screen name="Story" component={StoryScreen} />
            <Root.Screen name="PickupPass" component={PickupPassScreen} />
            <Root.Screen name="Kids" component={KidsScreen} options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Root.Screen name="Health" component={HealthScreen} />
            <Root.Screen name="Insights" component={InsightsScreen} />
            <Root.Screen name="Notifications" component={NotificationsScreen} />
            <Root.Screen name="Collectors" component={CollectorsScreen} />
            <Root.Screen name="IdCard" component={IdCardScreen} />
            <Root.Screen name="Alerts" component={AlertsScreen} />
            <Root.Screen name="Security" component={SecurityScreen} />
            <Root.Screen name="Event" component={EventScreen} options={{ presentation: 'modal' }} />
            <Root.Screen name="Receipt" component={ReceiptScreen} options={{ presentation: 'modal' }} />
            <Root.Screen name="Pay" component={PayScreen} options={{ presentation: 'modal' }} />
            <Root.Screen name="Absence" component={AbsenceScreen} options={{ presentation: 'modal' }} />
            <Root.Screen name="Viewer" component={PhotoViewerScreen} options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
          </>
        ) : onboarded ? (
          <Root.Screen name="Auth" component={AuthScreen} />
        ) : (
          <Root.Screen name="Onboarding" component={OnboardingScreen} />
        )}
      </Root.Navigator>
    </NavigationContainer>
  )
}
