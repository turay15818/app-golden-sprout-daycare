import { useCallback, useEffect, useRef, useState } from 'react'

export type AsyncState<T> = { data: T | null; error: string | null; loading: boolean; refreshing: boolean; reload: () => void; refresh: () => void }

// Small data hook for use-case calls. Handles loading, error, pull-to-refresh and unmount safety.
export function useAsync<T>(load: () => Promise<T>, deps: ReadonlyArray<unknown>): AsyncState<T> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const alive = useRef(true)
  const ticket = useRef(0)

  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])

  const run = useCallback(async (mode: 'load' | 'refresh') => {
    const mine = ++ticket.current
    if (mode === 'load') setLoading(true); else setRefreshing(true)
    try {
      const value = await load()
      if (alive.current && mine === ticket.current) { setData(value); setError(null) }
    } catch (e) {
      // A refusal the server worded for parents (e.g. "Fees are shown to the billing contact") is shown as is; anything else is a connection problem.
      const x = e as { status?: number; message?: string }
      const said = typeof x?.status === 'number' && ((x.status >= 400 && x.status < 500) || x.status === 501) && x.status !== 401 && x.status !== 429 && x.message
      if (alive.current && mine === ticket.current) setError(said ? x.message! : x?.status === 0 || x?.status === undefined ? 'We could not reach the nursery. Check your connection and try again.' : `The nursery's server had a problem (${x.status}). Please try again in a moment.`)
    } finally {
      if (alive.current && mine === ticket.current) { setLoading(false); setRefreshing(false) }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => { void run('load') }, [run])
  return { data, error, loading, refreshing, reload: () => void run('load'), refresh: () => void run('refresh') }
}
