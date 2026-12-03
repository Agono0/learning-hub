/**
 * Pairing failure states for local sync (spec 26 DISC-036).
 *
 * Every way pairing can fail has a named state, a plain-language reason and a next action. The
 * codes stay English for support and the copy is keyed off the code, never off message text. The
 * guidance never leaks detail that helps an attacker: `mismatch` says the code was wrong, not which
 * characters matched, and a crypto failure is generic with no retry hint.
 *
 * Two counters live here because both are pure state with no I/O: the streak that turns a third
 * failure in a row into the help article, and the entry lockout that five wrong code entries start.
 * The lockout applies to code entry only; the hosting device keeps showing a fresh code.
 */

/** Named pairing failures (DISC-036 rule 1). English for support; copy is keyed off these. */
export const PAIRING_FAILURE_CODES = [
  'expired',
  'locked',
  'mismatch',
  'peer_left',
  'unsupported_version',
  'permission_denied',
  'cancelled',
  'crypto_failure',
] as const

export type PairingFailureCode = (typeof PAIRING_FAILURE_CODES)[number]

/** What the sheet should offer next. `same_code` keeps the shown code while it is still valid. */
export type PairingRetry = 'same_code' | 'new_code' | 'none'

/** Where to send the user when the current path cannot work (DISC-036 rule 2). */
export type PairingFallback = 'code' | 'qr' | 'lan'

export interface PairingFailureGuidance {
  retry: PairingRetry
  fallback: PairingFallback | null
  /** i18n key for the failure screen copy. */
  copyKey: string
  /** False where showing a retry hint would help an attacker (rule 9). */
  offerRetryHint: boolean
}

const GUIDANCE: Record<PairingFailureCode, PairingFailureGuidance> = {
  expired: {
    retry: 'new_code',
    fallback: 'qr',
    copyKey: 'pairing.failed.expired',
    offerRetryHint: true,
  },
  locked: {
    retry: 'new_code',
    fallback: null,
    copyKey: 'pairing.failed.locked',
    offerRetryHint: true,
  },
  mismatch: {
    retry: 'same_code',
    fallback: 'qr',
    copyKey: 'pairing.failed.mismatch',
    offerRetryHint: true,
  },
  peer_left: {
    retry: 'same_code',
    fallback: 'lan',
    copyKey: 'pairing.failed.peerLeft',
    offerRetryHint: true,
  },
  unsupported_version: {
    retry: 'none',
    fallback: null,
    copyKey: 'pairing.failed.unsupportedVersion',
    offerRetryHint: false,
  },
  permission_denied: {
    retry: 'same_code',
    fallback: 'code',
    copyKey: 'pairing.failed.permissionDenied',
    offerRetryHint: true,
  },
  cancelled: {
    retry: 'same_code',
    fallback: null,
    copyKey: 'pairing.failed.cancelled',
    offerRetryHint: true,
  },
  crypto_failure: {
    retry: 'none',
    fallback: null,
    copyKey: 'pairing.failed.generic',
    offerRetryHint: false,
  },
}

/** The copy key, retry action and fallback for one failure. */
export function guidanceFor(code: PairingFailureCode): PairingFailureGuidance {
  return GUIDANCE[code]
}

/** Whether a failure is worth another attempt at all. */
export function isRetryable(code: PairingFailureCode): boolean {
  return GUIDANCE[code].retry !== 'none'
}

/** A third failure in a row shows the help article instead of another bare retry (rule 5). */
export const FAILURES_BEFORE_HELP = 3

/** Counts failures in a row; a success resets it. */
export class FailureStreak {
  private count = 0

  record(): { count: number; showHelp: boolean } {
    this.count += 1
    return { count: this.count, showHelp: this.count >= FAILURES_BEFORE_HELP }
  }

  reset(): void {
    this.count = 0
  }
}

/** Five wrong code entries lock entry for five minutes (rule 6, duration is our proposal). */
export const ENTRY_LOCKOUT_MS = 5 * 60 * 1000

/** Attempts that start the entry lockout (DISC-032 rule 3 sets the budget). */
export const ATTEMPTS_BEFORE_LOCKOUT = 5

/** Whether code entry is locked after `attempts` wrong entries made at `at`. */
export function entryLockout(
  attempts: number,
  at: number,
): { locked: boolean; until: number | null } {
  if (attempts < ATTEMPTS_BEFORE_LOCKOUT) return { locked: false, until: null }
  return { locked: true, until: at + ENTRY_LOCKOUT_MS }
}

/** Milliseconds left on the entry lockout, or 0 when entry is not locked or the window passed. */
export function entryLockRemaining(attempts: number, lockedAt: number, now: number): number {
  const { until } = entryLockout(attempts, lockedAt)
  if (until === null) return 0
  return Math.max(0, until - now)
}
