import type { StaffRole } from '../domain/identity/Session'

export type StaffTab = 'Today' | 'Room' | 'Day' | 'Pickup' | 'Children' | 'Fees' | 'Messages' | 'More'

/** What each role sees at the bottom of the phone. The server still decides what they may do; this only decides what is shown. */
export const tabsFor = (role: StaffRole): ReadonlyArray<StaffTab> =>
  role === 'teacher' ? ['Room', 'Day', 'Messages', 'More']
  : role === 'frontdesk' ? ['Pickup', 'Children', 'Fees', 'Messages', 'More']
  : ['Today', 'Children', 'Fees', 'Messages', 'More']
