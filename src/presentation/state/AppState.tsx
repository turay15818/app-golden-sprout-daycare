import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Container } from '../../app/container'
import type { Child } from '../../domain/child/Child'
import type { Session } from '../../domain/identity/Session'
import type { ChildId } from '../../domain/shared/Ids'

type Value = {
  container: Container
  booting: boolean
  onboarded: boolean
  completeOnboarding: () => void
  session: Session | null
  children: ReadonlyArray<Child>
  child: Child | null
  selectChild: (id: ChildId) => void
  signedIn: (s: Session) => void
  signOut: () => Promise<void>
}

const Ctx = createContext<Value | null>(null)

// Session + selected child. Everything else is fetched per screen through use cases.
export function AppStateProvider({ container, children: tree }: { container: Container; children: ReactNode }) {
  const [booting, setBooting] = useState(true)
  const [onboarded, setOnboarded] = useState(true)
  const [session, setSession] = useState<Session | null>(null)
  const [kids, setKids] = useState<ReadonlyArray<Child>>([])
  const [childId, setChildId] = useState<ChildId | null>(null)

  const hydrate = useCallback(async (s: Session | null) => {
    setSession(s)
    if (!s || s.audience === 'staff') { setKids([]); setChildId(null); return } // staff have no children of their own: the school's children are fetched by their own screens
    const list = await container.listChildren.execute(s.guardian.id)
    setKids(list)
    setChildId((cur) => cur ?? list[0]?.id ?? null)
    void container.push.register()
  }, [container])

  // The server ended this sign-in (another phone, or the nursery switched the account off): back to the sign-in screen.
  useEffect(() => container.sessionEvents.subscribe(() => { void hydrate(null) }), [container, hydrate])

  useEffect(() => {
    let alive = true
    Promise.all([container.signIn.restore().then(hydrate), container.onboardingStore.hasSeen().then((seen) => { if (alive) setOnboarded(seen) })]).finally(() => { if (alive) setBooting(false) })
    return () => { alive = false }
  }, [container, hydrate])

  const value = useMemo<Value>(() => ({
    container, booting, onboarded,
    completeOnboarding: () => { setOnboarded(true); void container.onboardingStore.markSeen() },
    session, children: kids,
    child: kids.find((k) => k.id === childId) ?? null,
    selectChild: setChildId,
    signedIn: (s) => { void hydrate(s) },
    signOut: async () => { await container.push.unregister(); await container.signIn.signOut(); await hydrate(null) },
  }), [container, booting, onboarded, session, kids, childId, hydrate])

  return <Ctx.Provider value={value}>{tree}</Ctx.Provider>
}

export function useApp(): Value {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp must be used inside AppStateProvider')
  return v
}
