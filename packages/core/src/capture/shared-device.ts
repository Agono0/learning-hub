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

/* ------------------------------------------------------------------ */
/* The wired half (CAP-34): what a surface shows, and what a count says */
/* ------------------------------------------------------------------ */

/**
 * Whether a capture control is offered in this session at all, and which line sits beside it. A
 * kiosk offers none: `sessionCapture('kiosk')` answers `allowed: false`, so the record button and the
 * camera are not rendered rather than rendered and refused. A guest gets the warning that says the
 * items leave with the session, and the account case gets nothing.
 */
export function captureControl(kind: SessionKind): { shown: boolean; line: string | null } {
  const rule = sessionCapture(kind)
  if (!rule.allowed) return { shown: false, line: 'capture.device.kioskNoCapture' }
  return { shown: true, line: rule.warning }
}

/** Whether the capture address and the clipper install are shown in this session. */
export function addressVisible(kind: SessionKind): { address: boolean; clipperInstall: boolean } {
  if (kind === 'kiosk') {
    const kiosk = kioskFeatures()
    return { address: kiosk.captureAddress, clipperInstall: kiosk.clipperInstall }
  }
  return { address: true, clipperInstall: true }
}

/**
 * The sign-out line for the captures a session leaves behind: a count and a plural, never a claim
 * that the device is clean. Zero says nothing, so a session with no captures is not told about any.
 */
export function guestCaptureCount(cleared: readonly string[]): {
  count: number
  line: string | null
} {
  const count = cleared.filter((name) => name.startsWith('capture.outbox.')).length
  if (count === 0) return { count: 0, line: null }
  return { count, line: 'capture.device.signOutCaptures' }
}
