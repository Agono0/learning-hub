'use client'

/**
 * Reading on a shared or borrowed device (spec 18/09 RDX-008).
 *
 * The rules are in `@learning-hub/core/reading/guest`: a guest opens what is already on the device
 * and what a link shares, writes nothing that outlives the session, and leaves nothing behind when
 * they sign out. This is the browser half — where the session lives, what a guest may not save, and
 * what signing out actually removes from the device.
 *
 * The session is one flag in `sessionStorage`, not `localStorage`: closing the tab is a sign-out,
 * which is the behaviour someone reading on a borrowed phone expects. Signing out clears the keys
 * the reader wrote and the cached images, and reports each one it cleared so the screen can say it
 * rather than claim it.
 */
import {
  GUEST_ARTIFACTS,
  guestSession,
  onSignOut,
  type Session,
} from '@learning-hub/core/reading/guest'
import {
  CAPTURE_SIGNOUT_KEYS,
  currentOutboxAccount,
  localOutboxStore,
  removeAccountCaptures,
  type OutboxSignOutStore,
} from '@/lib/capture-outbox-store'

const FLAG = 'reading.guest'

/** The keys a reading session writes on this device, which is what a sign-out has to clear. */
const READING_KEY_PREFIX = 'reading.'

export function currentSession(): Session {
  if (typeof window === 'undefined') return { kind: 'account' }
  try {
    return window.sessionStorage.getItem(FLAG) === '1' ? guestSession() : { kind: 'account' }
  } catch {
    return { kind: 'account' }
  }
}

export function enterGuest(): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(FLAG, '1')
  } catch {
    // A browser with storage off still reads; the session simply cannot be remembered.
  }
}

export interface SignOutReport {
  /** What was removed, named one by one. */
  cleared: string[]
  progressKey: string
  noteKey: string
}

/**
 * Signing out: every key the reader wrote, then the capture artifacts the session leaves behind
 * (the four capture keys, the account's queued outbox rows and every guest-marked row, CAP-007),
 * then the cached images. A guest never had positions, statistics, annotations or cards to clear,
 * because they were refused while the session was on. Everything removed is named in `cleared`,
 * so the sign-out line says it rather than claims it.
 */
export async function signOutGuest(
  opts: { outbox?: OutboxSignOutStore; accountId?: string } = {},
): Promise<SignOutReport> {
  const report = onSignOut(currentSession())
  const cleared: string[] = []
  if (typeof window === 'undefined') return { ...report, cleared }

  try {
    const keys: string[] = []
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index)
      if (key !== null && key.startsWith(READING_KEY_PREFIX)) keys.push(key)
    }
    for (const key of keys) {
      window.localStorage.removeItem(key)
      cleared.push(key)
    }
    window.sessionStorage.removeItem(FLAG)
    cleared.push(FLAG)
  } catch {
    // Storage refused mid-way: what was cleared is what is reported.
  }

  const captures = await removeAccountCaptures(
    opts.outbox ?? localOutboxStore,
    opts.accountId ?? currentOutboxAccount(),
  )
  cleared.push(...captures.keys)
  for (const row of captures.rows) {
    // A guest's queued capture is named as one, so the line says it left with the session.
    cleared.push(
      row.sessionMark === 'guest'
        ? `capture.outbox.guest.${row.clientId}`
        : `capture.outbox.row.${row.clientId}`,
    )
  }

  if (typeof caches !== 'undefined') {
    try {
      const names = await caches.keys()
      for (const name of names) {
        if (await caches.delete(name)) cleared.push(name)
      }
    } catch {
      // Cache storage is optional; a browser without it has nothing to clear.
    }
  }

  return { ...report, cleared }
}

/** The capture artifacts a sign-out removes with the reading ones (spec 17.06 CAP-007). */
export const CAPTURE_ARTIFACTS: readonly string[] = [
  ...CAPTURE_SIGNOUT_KEYS,
  'captureOutboxRows',
  'guestCaptures',
]

/** The names the sign-out line is allowed to promise, so the copy and the code agree. */
export function guestArtifacts(): readonly string[] {
  return [...GUEST_ARTIFACTS, ...CAPTURE_ARTIFACTS]
}
