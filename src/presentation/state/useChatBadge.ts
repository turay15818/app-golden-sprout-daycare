import { useCallback, useEffect, useState } from 'react'
import { AppState } from 'react-native'
import type { Container } from '../../app/container'
import type { Child } from '../../domain/child/Child'

/** Unread messages for whoever is signed in: the school's inbox for staff, the sum over their children's threads for a parent. */
export async function unreadCount(container: Pick<Container, 'school' | 'listThreads'>, staff: boolean, children: ReadonlyArray<Pick<Child, 'id'>>): Promise<number> {
  if (staff) return container.school.unread()
  const lists = await Promise.all(children.map((k) => container.listThreads.execute(k.id)))
  return lists.reduce((n, l) => n + l.reduce((m, t) => m + t.unread, 0), 0)
}

/** The number on the Chat tab. Refreshes when `trigger` changes (a tab switch or coming back from a thread), when the app returns to the front, and every 30 seconds. A failed read keeps the last number. */
export function useChatBadge(container: Container, staff: boolean, children: ReadonlyArray<Pick<Child, 'id'>>, trigger: unknown): number {
  const [n, setN] = useState(0)
  const ids = children.map((k) => k.id).join(',')
  const load = useCallback(() => { unreadCount(container, staff, children).then(setN, () => undefined) }, [container, staff, ids]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [load, trigger])
  useEffect(() => {
    const t = setInterval(load, 30_000)
    const s = AppState.addEventListener('change', (st) => { if (st === 'active') load() })
    return () => { clearInterval(t); s.remove() }
  }, [load])
  return n
}
