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
