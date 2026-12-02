import { useEffect, useState } from 'react'
import type { Container } from '../../app/container'

// Live view of the offline queue: how many changes are waiting, and whether the phone is online.
export function useOutbox(container: Container) {
  const [waiting, setWaiting] = useState(container.outbox.pending().length)
  const [online, setOnline] = useState(container.connectivity.isOnline())
  useEffect(() => {
    const a = container.outbox.subscribe(() => setWaiting(container.outbox.pending().length))
    const b = container.connectivity.subscribe(setOnline)
    return () => { a(); b() }
  }, [container])
  return { waiting, online }
}
