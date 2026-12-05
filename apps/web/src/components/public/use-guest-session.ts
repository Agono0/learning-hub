'use client'
// Motion: a hook with no markup; the surface it feeds (public.guest-banner) registers through @/motion.
/**
 * The guest session a shared link opens in (spec 16.46 PRO-002), kept in the tab and nowhere else.
 *
 * A reader who arrives at `/p/<token>` has no account: the address is the whole credential, so the
 * session starts by itself when the link allows guests, lasts two hours, and leaves nothing on the
 * device. What it keeps is one number in this tab's `sessionStorage` - when it started - and closing
 * the tab takes that with it. Nothing is written to `localStorage` and nothing is sent anywhere.
 */
import { useCallback, useEffect, useState } from 'react'
import {
  guestArrival,
  guestView,
  startGuest,
  type GuestSession,
  type GuestView,
} from '@learning-hub/core/privacy/guest'

/** Where this tab remembers when its guest session started. */
export const GUEST_SESSION_KEY = 'lh-guest-session'

/** The one other thing a guest session keeps: which theme this reader chose, in this tab only. */
export const GUEST_THEME_KEY = 'lh-guest-theme'

/** How often the page re-checks the clock, so a session that runs out says so without a reload. */
const TICK_MS = 30_000

function tabStorage(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    /* a browser with storage turned off keeps nothing, which is what a guest wants anyway */
    return null
  }
}

function readStartedAt(): number | null {
  const store = tabStorage()
  if (!store) return null
  const startedAtMs = Number(store.getItem(GUEST_SESSION_KEY) ?? '')
  return Number.isFinite(startedAtMs) && startedAtMs > 0 ? startedAtMs : null
}

export interface GuestSessionState {
  /** What the surface draws, or null when the link does not allow guests. */
  view: GuestView | null
  /** Starts a fresh session after the two hours are up. */
  restart: () => void
}

export function useGuestSession(allowsGuests: boolean): GuestSessionState {
  const [session, setSession] = useState<GuestSession | null>(null)
  const [, setTick] = useState(0)

  // Arriving opens a session, and coming back inside the two hours resumes the same one.
  useEffect(() => {
    const arrival = guestArrival({
      storedStartedAt: readStartedAt(),
      nowMs: Date.now(),
      allowsGuests,
    })
    if (arrival.persist && arrival.session) {
      tabStorage()?.setItem(GUEST_SESSION_KEY, String(arrival.session.startedAtMs))
    }
    if (arrival.expired) tabStorage()?.removeItem(GUEST_SESSION_KEY)
    setSession(arrival.session)
  }, [allowsGuests])

  // The session ends by itself at two hours; the banner has to say so without a reload.
  useEffect(() => {
    if (!session) return
    const id = window.setInterval(() => setTick((n) => n + 1), TICK_MS)
    return () => window.clearInterval(id)
  }, [session])

  // Leaving clears what the session kept (rule 2), including the theme it remembered.
  useEffect(
    () => () => {
      const store = tabStorage()
      store?.removeItem(GUEST_SESSION_KEY)
      store?.removeItem(GUEST_THEME_KEY)
    },
    [],
  )

  const restart = useCallback(() => {
    const started = startGuest(Date.now())
    tabStorage()?.setItem(GUEST_SESSION_KEY, String(started.startedAtMs))
    setSession(started)
  }, [])

  return { view: session ? guestView(session, Date.now()) : null, restart }
}
