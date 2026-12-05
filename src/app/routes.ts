// Navigation contract. Types only, so screens can depend on it without importing the navigators.
import type { NavigatorScreenParams } from '@react-navigation/native'
import type { InvoiceId, PhotoId, ReceiptId, ThreadId } from '../domain/shared/Ids'

export type TabParams = {
  TodayTab: undefined
  LearnTab: undefined
  CalendarTab: undefined
  MessagesTab: undefined
  FeesTab: undefined
  MoreTab: undefined
}

export type StaffTabParams = { Today: undefined; Room: undefined; Day: undefined; Pickup: undefined; Children: undefined; Fees: undefined; Messages: undefined; More: undefined }

// Every screen lives in one native stack and draws its own header, so tabs, pushes and sheets look like one product.
export type RootParams = {
  Onboarding: undefined
  Auth: undefined
  Tabs: NavigatorScreenParams<TabParams> | undefined
  StaffTabs: NavigatorScreenParams<StaffTabParams> | undefined
  StaffRoster: { roomId: string; title: string }
  StaffSheet: { childId: string }
  StaffChild: { childId: string }
  StaffFamily: { familyId: string }
  StaffThread: { threadId: string; title: string }
  StaffNewMessage: undefined
  Thread: { threadId: ThreadId; title: string; readOnly?: boolean }
  NewMessage: undefined
  Moments: undefined
  Story: undefined
  PickupPass: undefined
  Collectors: undefined
  IdCard: undefined
  Alerts: undefined
  Receipt: { receiptId: ReceiptId }
  Event: { eventId: string }
  Pay: { invoiceId: InvoiceId } | undefined
  Absence: undefined
  Health: undefined
  Kids: { game?: import('../domain/learning/Learning').GameId; words?: boolean } | undefined
  Insights: undefined
  Notifications: undefined
  Security: undefined
  Viewer: { photoId: PhotoId }
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    interface RootParamList extends RootParams {}
  }
}
