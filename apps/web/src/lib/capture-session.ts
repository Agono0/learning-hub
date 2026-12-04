'use client'

/**
 * Which session the capture surfaces are running under (CAP-34, spec 17.06 CAP-007).
 *
 * Three kinds, and the rules for each live in `@learning-hub/core/capture/shared-device`: an account
 * captures normally; a guest captures and the items leave with the session; a kiosk does not capture
 * at all and shows neither the capture address nor the clipper install.
 *
 * The guest half is the reading session the app already keeps (`reading-guest.ts`, one flag in
 * sessionStorage, so closing the tab is a sign-out). The kiosk half is a device flag a kiosk
 * deployment sets before the app loads, also in sessionStorage so it ends with the tab: this app has
 * no screen that switches a device into kiosk mode, and inventing one here would be a feature, not a
 * wiring. The switch is the launch address: a kiosk deployment opens the app with `?kiosk=1` and the
 * tab is a kiosk session from then on (`?kiosk=0` ends it), read by `sessionKind()` and by
 * `useSessionKind()`. It is tab-scoped on purpose: closing the tab ends it, like a guest session.
 */
import { useEffect, useState } from 'react'
import { guestDestinations, type SessionKind } from '@learning-hub/core/capture'
import { currentSession } from '@/lib/reading-guest'

/** The kiosk flag. `'1'` means this tab is a kiosk session. */
export const KIOSK_KEY = 'lh.device.kiosk.v1'

/** Turns kiosk mode on or off for this tab. */
export function setKioskSession(on: boolean): void {
  if (typeof window === 'undefined') return
  try {
    if (on) window.sessionStorage.setItem(KIOSK_KEY, '1')
    else window.sessionStorage.removeItem(KIOSK_KEY)
  } catch {
    // A browser with storage off cannot remember the mode; the session reads as an account.
  }
}

/**
 * The kiosk switch a launch address carries: `?kiosk=1` turns it on for this tab, `?kiosk=0` turns
 * it off, anything else leaves the tab as it was. Returns the state it set, or null when the address
 * says nothing about it.
 */
export function applyKioskLaunch(search: string): boolean | null {
  const value = new URLSearchParams(search).get('kiosk')
  if (value !== '1' && value !== '0') return null
  setKioskSession(value === '1')
  return value === '1'
}

/** The session this tab is in. Kiosk wins over guest: a kiosk never captures. */
export function sessionKind(): SessionKind {
  if (typeof window === 'undefined') return 'account'
  applyKioskLaunch(window.location.search)
  try {
    if (window.sessionStorage.getItem(KIOSK_KEY) === '1') return 'kiosk'
  } catch {
    return 'account'
  }
  return currentSession().kind === 'guest' ? 'guest' : 'account'
}

/**
 * The session kind, read after mount so a server render and the first client render agree. Before
 * the effect runs it answers `account`, which is the permissive default: a kiosk screen shows its
 * capture controls for one frame rather than a guest losing a button they can use.
 */
export function useSessionKind(): SessionKind {
  const [kind, setKind] = useState<SessionKind>('account')
  useEffect(() => {
    setKind(sessionKind())
  }, [])
  return kind
}

/**
 * The decks a session may be offered as a capture destination (CAP-007 rule 3). A deck belongs to the
 * account, so it is outside a guest session and is not offered: the guest's captures go to the inbox
 * on this device, which leaves with the session. An account or kiosk session sees every deck.
 */
export function offeredDecks<T extends { id: number | string }>(
  kind: SessionKind,
  decks: T[],
): T[] {
  if (kind !== 'guest') return decks
  const { offered } = guestDestinations(
    decks.map((deck) => ({ id: String(deck.id), inSession: false })),
  )
  return decks.filter((deck) => offered.includes(String(deck.id)))
}
