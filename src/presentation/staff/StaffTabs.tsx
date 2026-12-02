import React from 'react'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { tabsFor, type StaffTab } from '../../app/staffTabs'
import { TabBar } from '../../app/TabBar'
import type { StaffTabParams } from '../../app/routes'
import { useApp } from '../state/AppState'
import { StaffMore } from './StaffMore'
import { StaffDay } from './StaffDay'
import { StaffChildren } from './StaffChildren'
import { StaffFees } from './StaffFees'
import { StaffMessages } from './StaffMessages'
import { StaffPickup } from './StaffPickup'
import { StaffRoom } from './StaffRoster'
import { StaffQueueBanner } from './StaffQueueBanner'
import { StaffToday } from './StaffToday'

const Tabs = createBottomTabNavigator<StaffTabParams>()

// Each task that builds a screen swaps its placeholder here.
const screens: Record<StaffTab, React.ComponentType> = {
  Today: StaffToday, Room: StaffRoom, Day: StaffDay, Pickup: StaffPickup,
  Children: StaffChildren, Fees: StaffFees, Messages: StaffMessages, More: StaffMore,
}

export function StaffTabs() {
  const { session } = useApp()
  const list = tabsFor(session?.role ?? 'teacher')
  return (
    <>
      <Tabs.Navigator tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
        {list.map((name) => <Tabs.Screen key={name} name={name} component={screens[name]} />)}
      </Tabs.Navigator>
      <StaffQueueBanner />
    </>
  )
}
