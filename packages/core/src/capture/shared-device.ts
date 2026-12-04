/**
 * Capturing on a shared device (spec 17.06, CAP-007).
 *
 * A guest can capture, and the items are marked guest and removed on sign-out with a warning. A
 * kiosk session turns off the clipper install and the capture address, a guest is offered no
 * destination outside the session, no draft text survives the session, and the sign-in screen states
 * the rules.
 */

export type SessionKind = 'account' | 'guest' | 'kiosk'

/** Guest items are marked, and they leave with the session (rule 1). */
export function sessionCapture(kind: SessionKind): {
  allowed: boolean
  marked: 'guest' | null
  removedOnSignOut: boolean
  warning: string | null
} {
  if (kind === 'kiosk')
    return { allowed: false, marked: null, removedOnSignOut: false, warning: null }
  if (kind === 'guest') {
    return {
      allowed: true,
      marked: 'guest',
      removedOnSignOut: true,
      warning: 'capture.device.guestWarning',
    }
  }
  return { allowed: true, marked: null, removedOnSignOut: false, warning: null }
}

/** A kiosk session turns off the clipper install and the capture address (rule 2). */
export function kioskFeatures(): { clipperInstall: false; captureAddress: false } {
  return { clipperInstall: false, captureAddress: false }
}

/**
 * How an outbox item made in this session is marked, and whether sign-out removes it (rule 1,
 * CAP-007). The outbox store stamps this on each row it writes, so a guest's queued capture is
 * marked on the row and leaves the device with the session instead of draining under the next
 * account.
 */
export function outboxItemMark(kind: SessionKind): {
  sessionMark: 'guest' | null
  removedOnSignOut: boolean
} {
  const rule = sessionCapture(kind)
  return { sessionMark: rule.marked, removedOnSignOut: rule.removedOnSignOut }
}

/** A guest is offered no destination outside the session (rule 3). */
export function guestDestinations(destinations: { id: string; inSession: boolean }[]): {
  offered: string[]
  hidden: string[]
} {
  return {
    offered: destinations.filter((d) => d.inSession).map((d) => d.id),
    hidden: destinations.filter((d) => !d.inSession).map((d) => d.id),
  }
}

/** No draft text survives a guest session (rule 4). */
export function guestDraft(kind: SessionKind): { keepsDraft: boolean } {
  return { keepsDraft: kind === 'account' }
}

/** The sign-in screen states the rules for a shared device (rule 5). */
export function sharedDeviceNotice(): { template: string; lines: string[] } {
  return {
    template: 'capture.device.notice',
    lines: ['capture.device.noticeGuest', 'capture.device.noticeKiosk'],
  }
}
