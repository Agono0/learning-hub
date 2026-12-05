/**
 * Getting back in after losing a phone (spec 11.60, PRM-640 to PRM-649).
 *
 * Recovery restores a sign in. It does not restore access. The rules this module holds:
 *
 * - The steps run in a fixed order. A hold of 15 minutes with a second factor, 60 without, cannot be
 *   skipped by starting again (PRM-641 rules 1, 2 and 6).
 * - Recovery verifies the address, then issues a session on the new device (PRM-640 rule 1).
 * - Recovery changes no share, membership, role or item permission (PRM-640 rule 2, PRM-645 rule 1).
 * - Every session tied to the lost device is revoked, and the count is returned (PRM-640 rule 4).
 * - Recovery never unlocks the vault (PRM-640 rule 5, PRM-649 rule 2).
 * - A recovery within 24 hours of a password change is held for review (PRM-640 rule 6).
 * - The record holds no password, code or factor secret (PRM-647 rule 2).
 *
 * Times are epoch milliseconds.
 */

export const RECOVERY_STEPS = [
  'identify',
  'verify_address',
  'hold',
  'new_password',
  'revoke_sessions',
  'sign_in',
] as const

export type RecoveryStep = (typeof RECOVERY_STEPS)[number]

export const HOLD_WITH_SECOND_FACTOR_MS = 15 * 60 * 1000
export const HOLD_WITHOUT_SECOND_FACTOR_MS = 60 * 60 * 1000
export const PASSWORD_CHANGE_REVIEW_MS = 24 * 60 * 60 * 1000
export const RECENT_SHARE_WINDOW_MS = 24 * 60 * 60 * 1000

export function holdDurationMs(hasSecondFactor: boolean): number {
  return hasSecondFactor ? HOLD_WITH_SECOND_FACTOR_MS : HOLD_WITHOUT_SECOND_FACTOR_MS
}

/**
 * The start of the hold. Starting again does not move it: the earliest recorded start stands, so a
 * restarted flow cannot shorten the wait (PRM-641 rule 6).
 */
export function holdStartedAt(existingStart: number | null, now: number): number {
  return existingStart ?? now
}

export function holdEndsAt(startedAt: number, hasSecondFactor: boolean): number {
  return startedAt + holdDurationMs(hasSecondFactor)
}

/** The countdown the screen shows, in milliseconds, never negative. */
export function holdRemainingMs(startedAt: number, hasSecondFactor: boolean, now: number): number {
  return Math.max(0, holdEndsAt(startedAt, hasSecondFactor) - now)
}

export function canSetNewPassword(startedAt: number, hasSecondFactor: boolean, now: number): boolean {
  return now >= holdEndsAt(startedAt, hasSecondFactor)
}

export interface SessionRow {
  readonly id: string
  readonly accountId: string
  readonly deviceId: string
  readonly createdAt: number
  readonly revokedAt: number | null
}

export interface ShareRow {
  readonly id: string
  readonly itemId: string
  readonly granteeId: string
  readonly createdFromDeviceId: string
  readonly createdAt: number
}

export type RecoveryRoute = 'address' | 'factor' | 'vouch' | 'sole_admin'

export interface RecoveryInput {
  readonly recoveryId: string
  readonly accountId: string
  readonly route: RecoveryRoute
  readonly lostDeviceId: string
  readonly newDeviceId: string
  readonly newSessionId: string
  readonly addressVerified: boolean
  readonly hasSecondFactor: boolean
  readonly startedAt: number
  readonly lastPasswordChangeAt: number | null
  readonly sessions: readonly SessionRow[]
  readonly now: number
}

export type RecoveryOutcome =
  | { readonly kind: 'refused'; readonly reason: 'address_not_verified' }
  | { readonly kind: 'held'; readonly reason: 'password_changed_recently'; readonly reviewUntil: number }
  | {
      readonly kind: 'recovered'
      readonly sessions: readonly SessionRow[]
      readonly newSession: SessionRow
      readonly revokedCount: number
      readonly sharesChanged: false
      readonly vaultUnlocked: false
    }

/**
 * Runs the final recovery step. The caller has already completed the hold and the new password.
 * Refusal and hold are checked first, so a held recovery issues no session.
 */
export function recoverAccount(input: RecoveryInput): RecoveryOutcome {
  if (!input.addressVerified) return { kind: 'refused', reason: 'address_not_verified' }

  if (
    input.lastPasswordChangeAt !== null &&
    input.now - input.lastPasswordChangeAt < PASSWORD_CHANGE_REVIEW_MS
  ) {
    return {
      kind: 'held',
      reason: 'password_changed_recently',
      reviewUntil: input.lastPasswordChangeAt + PASSWORD_CHANGE_REVIEW_MS,
    }
  }

  let revokedCount = 0
  const sessions = input.sessions.map((session) => {
    if (session.accountId === input.accountId && session.deviceId === input.lostDeviceId && session.revokedAt === null) {
      revokedCount += 1
      return { ...session, revokedAt: input.now }
    }
    return session
  })

  const newSession: SessionRow = {
    id: input.newSessionId,
    accountId: input.accountId,
    deviceId: input.newDeviceId,
    createdAt: input.now,
    revokedAt: null,
  }

  return {
    kind: 'recovered',
    sessions: [...sessions, newSession],
    newSession,
    revokedCount,
    sharesChanged: false,
    vaultUnlocked: false,
  }
}

/** Shares created from the lost device inside the window, listed once for the person to confirm (PRM-645 rules 3 and 7). */
export function recentSharesToConfirm(shares: readonly ShareRow[], lostDeviceId: string, now: number): ShareRow[] {
  return shares.filter(
    (share) => share.createdFromDeviceId === lostDeviceId && now - share.createdAt <= RECENT_SHARE_WINDOW_MS,
  )
}

/** Set equality on permission ids before and after recovery (PRM-640 rule 7). */
export function permissionSetEqual(before: readonly string[], after: readonly string[]): boolean {
  const a = new Set(before)
  const b = new Set(after)
  if (a.size !== b.size) return false
  for (const id of a) {
    if (!b.has(id)) return false
  }
  return true
}

export interface RecoveryRecord {
  readonly recoveryId: string
  readonly accountId: string
  readonly route: RecoveryRoute
  readonly stepTimes: Partial<Record<RecoveryStep, number>>
  readonly outcome: RecoveryOutcome['kind']
  readonly revokedCount: number
}

/** The audit record for a recovery. It has no field that can hold a password, a code or a secret (PRM-647 rule 2). */
export function recoveryRecord(
  input: Pick<RecoveryInput, 'recoveryId' | 'accountId' | 'route'>,
  stepTimes: Partial<Record<RecoveryStep, number>>,
  outcome: RecoveryOutcome,
): RecoveryRecord {
  return {
    recoveryId: input.recoveryId,
    accountId: input.accountId,
    route: input.route,
    stepTimes,
    outcome: outcome.kind,
    revokedCount: outcome.kind === 'recovered' ? outcome.revokedCount : 0,
  }
}
