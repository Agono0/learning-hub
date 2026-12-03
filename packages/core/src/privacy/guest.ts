/**
 * @file guest.ts
 * @description Reading a shared link without leaving anything behind (spec 16.46 PRO-002).
 *
 * Someone opens a link a colleague sent them on a device that is not theirs. They should be able to
 * read it, and afterwards the device should hold nothing about them: no cache, no capture, no name.
 *
 * This module is the guest session: it starts without a sign in when the link allows guests, it ends
 * after two hours, it never allows capture, it clears on exit, and the banner says so, because a
 * reader who does not know they are a guest will wonder why their highlight button is gone.
 */

import type { Translator } from '../i18n'

/** A guest session lasts two hours, then asks again (rule 5). */
export const GUEST_SESSION_MS = 2 * 60 * 60_000

/** What a guest session is, kept small on purpose: a start time is all it needs. */
export interface GuestSession {
  startedAtMs: number
}

/** True when a shared link may be opened as a guest: the link has to allow it (rules 1 and 6). */
export function canStartGuest(link: { allowsGuests: boolean }): boolean {
  return link.allowsGuests
}

/** Starts a guest session, which needs no sign in (rule 1). */
export function startGuest(startedAtMs: number): GuestSession {
  return { startedAtMs }
}

/** True once the session has run past its two hours (rule 5). */
export function guestExpired(
  session: GuestSession,
  nowMs: number,
  windowMs: number = GUEST_SESSION_MS,
): boolean {
  return nowMs - session.startedAtMs >= windowMs
}

/**
 * Whether a guest may capture (rule 3). Never: capture writes into the reader's own library, and a
 * guest has no library on this device to write into.
 */
export function guestCanCapture(): boolean {
  return false
}

/** Whether leaving a guest session clears what it touched (rule 2). It always does. */
export function guestClearsOnExit(): boolean {
  return true
}

/** The banner that says this is a guest session (rule 4). */
export function guestBanner(t: Translator): string {
  return t.t('privacy.guest.banner')
}

/**
 * What a guest surface draws for one session: which state it is in, which line says so, how long the
 * session lasts, and the two rules that are enforced rather than described - capture never happens
 * and leaving always clears. One call, so no surface can state one rule and enforce another.
 */
export interface GuestView {
  state: 'active' | 'expired'
  /** The catalog key for the line that says which state this is. */
  bannerKey: string
  /** The session's length in hours, for the line that says how long it lasts. */
  hours: number
  canCapture: boolean
  clearsOnExit: boolean
}

export function guestView(
  session: GuestSession,
  nowMs: number,
  windowMs: number = GUEST_SESSION_MS,
): GuestView {
  const expired = guestExpired(session, nowMs, windowMs)
  return {
    state: expired ? 'expired' : 'active',
    bannerKey: expired ? 'privacy.guest.expired' : 'privacy.guest.banner',
    hours: Math.max(1, Math.round(windowMs / 3_600_000)),
    canCapture: guestCanCapture(),
    clearsOnExit: guestClearsOnExit(),
  }
}

/**
 * What happens when a reader arrives at a shared link: resume the session this tab remembers, start
 * one, or find the remembered one over and start nothing. The caller owns the storage, so the rule
 * lives here where it can be read and tested without a browser.
 */
export interface GuestArrival {
  /** The session the surface draws, or null when the link does not allow guests. */
  session: GuestSession | null
  /** True when the caller should write this start time into the tab. */
  persist: boolean
  /** True when the remembered session is over and the tab's copy should go. */
  expired: boolean
}

export function guestArrival(input: {
  storedStartedAt: number | null
  nowMs: number
  allowsGuests: boolean
  windowMs?: number
}): GuestArrival {
  if (!canStartGuest({ allowsGuests: input.allowsGuests })) {
    return { session: null, persist: false, expired: false }
  }
  const stored = input.storedStartedAt
  if (stored !== null && Number.isFinite(stored) && stored > 0) {
    const session = startGuest(stored)
    return { session, persist: false, expired: guestExpired(session, input.nowMs, input.windowMs) }
  }
  return { session: startGuest(input.nowMs), persist: true, expired: false }
}
