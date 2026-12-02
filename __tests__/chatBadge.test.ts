import { unreadCount } from '../src/presentation/state/useChatBadge'

const threads = (...unread: number[]) => unread.map((u) => ({ unread: u }))

test('staff see the school inbox total', async () => {
  const school = { unread: jest.fn().mockResolvedValue(4) }
  const listThreads = { execute: jest.fn() }
  expect(await unreadCount({ school, listThreads } as never, true, [])).toBe(4)
  expect(listThreads.execute).not.toHaveBeenCalled()
})

test('a parent sees unread across all their children, and nothing when there are none', async () => {
  const listThreads = { execute: jest.fn(async (id: string) => (id === 'a' ? threads(1, 2) : threads(0, 3))) }
  const school = { unread: jest.fn() }
  expect(await unreadCount({ school, listThreads } as never, false, [{ id: 'a' }, { id: 'b' }])).toBe(6)
  expect(await unreadCount({ school, listThreads } as never, false, [])).toBe(0)
  expect(school.unread).not.toHaveBeenCalled()
})
