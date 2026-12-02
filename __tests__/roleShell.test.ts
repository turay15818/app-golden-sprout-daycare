import { tabsFor } from '../src/app/staffTabs'
import { STAFF_ROLES } from '../src/domain/identity/Session'

describe('the phone shows each role its own tabs', () => {
  it('teacher: room, day sheet, messages, more', () => expect(tabsFor('teacher')).toEqual(['Room', 'Day', 'Messages', 'More']))
  it('front desk: pickup, children, fees, messages, more', () => expect(tabsFor('frontdesk')).toEqual(['Pickup', 'Children', 'Fees', 'Messages', 'More']))
  it('manager and owner: the whole school', () => {
    expect(tabsFor('manager')).toEqual(['Today', 'Children', 'Fees', 'Messages', 'More'])
    expect(tabsFor('owner')).toEqual(['Today', 'Children', 'Fees', 'Messages', 'More'])
  })
  it('every role can reach Messages and More (where sign-out lives)', () => {
    for (const r of STAFF_ROLES) { expect(tabsFor(r)).toContain('Messages'); expect(tabsFor(r)).toContain('More') }
  })
  it('no role has more than five tabs, so the floating bar stays readable', () => {
    for (const r of STAFF_ROLES) expect(tabsFor(r).length).toBeLessThanOrEqual(5)
  })
})
