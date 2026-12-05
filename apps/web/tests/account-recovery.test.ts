/** Getting back in after losing a phone (spec 11.60, PRM-640 to PRM-649). */
import { describe, expect, it } from 'vitest'
import {
  HOLD_WITHOUT_SECOND_FACTOR_MS,
  HOLD_WITH_SECOND_FACTOR_MS,
  PASSWORD_CHANGE_REVIEW_MS,
  canSetNewPassword,
  holdRemainingMs,
  holdStartedAt,
  permissionSetEqual,
  recentSharesToConfirm,
  recoverAccount,
  recoveryRecord,
  type RecoveryInput,
  type SessionRow,
} from '@learning-hub/core/accounts/recovery'

const NOW = 1_800_000_000_000
const sessions: SessionRow[] = [
  { id: 's-lost-1', accountId: 'acc-1', deviceId: 'phone-old', createdAt: NOW - 500, revokedAt: null },
  { id: 's-lost-2', accountId: 'acc-1', deviceId: 'phone-old', createdAt: NOW - 400, revokedAt: null },
  { id: 's-laptop', accountId: 'acc-1', deviceId: 'laptop', createdAt: NOW - 300, revokedAt: null },
]

function input(overrides: Partial<RecoveryInput> = {}): RecoveryInput {
  return {
    recoveryId: 'rec-1',
    accountId: 'acc-1',
    route: 'address',
    lostDeviceId: 'phone-old',
    newDeviceId: 'tablet-new',
    newSessionId: 's-new',
    addressVerified: true,
    hasSecondFactor: true,
    startedAt: NOW - HOLD_WITH_SECOND_FACTOR_MS,
    lastPasswordChangeAt: null,
    sessions,
    now: NOW,
    ...overrides,
  }
}

describe('recovery steps and holds', () => {
  it('uses a 15 minute hold with a second factor and 60 minutes without (PRM-641 rule 2)', () => {
    expect(HOLD_WITH_SECOND_FACTOR_MS).toBe(15 * 60 * 1000)
    expect(HOLD_WITHOUT_SECOND_FACTOR_MS).toBe(60 * 60 * 1000)
    expect(holdRemainingMs(NOW, true, NOW)).toBe(HOLD_WITH_SECOND_FACTOR_MS)
    expect(holdRemainingMs(NOW, false, NOW + HOLD_WITHOUT_SECOND_FACTOR_MS + 1)).toBe(0)
  })

  it('cannot be skipped by starting the flow again (PRM-641 rule 6)', () => {
    const first = holdStartedAt(null, NOW)
    const restarted = holdStartedAt(first, NOW + 10 * 60 * 1000)
    expect(restarted).toBe(first)
    expect(canSetNewPassword(restarted, true, NOW + 10 * 60 * 1000)).toBe(false)
    expect(canSetNewPassword(restarted, true, NOW + HOLD_WITH_SECOND_FACTOR_MS)).toBe(true)
  })
})

describe('recoverAccount', () => {
  it('refuses when the address is not verified (PRM-640 rule 1)', () => {
    expect(recoverAccount(input({ addressVerified: false }))).toEqual({
      kind: 'refused',
      reason: 'address_not_verified',
    })
  })

  it('holds a recovery within 24 hours of a password change and issues no session (PRM-640 rule 6)', () => {
    const outcome = recoverAccount(input({ lastPasswordChangeAt: NOW - 60 * 1000 }))
    expect(outcome.kind).toBe('held')
    if (outcome.kind === 'held') expect(outcome.reviewUntil).toBe(NOW - 60 * 1000 + PASSWORD_CHANGE_REVIEW_MS)
  })

  it('revokes every session on the lost device, issues one on the new device, and reports the count (PRM-640 rule 4)', () => {
    const outcome = recoverAccount(input())
    expect(outcome.kind).toBe('recovered')
    if (outcome.kind !== 'recovered') return
    expect(outcome.revokedCount).toBe(2)
    expect(outcome.sessions.filter((s) => s.deviceId === 'phone-old' && s.revokedAt !== null)).toHaveLength(2)
    expect(outcome.sessions.find((s) => s.deviceId === 'laptop')?.revokedAt).toBeNull()
    expect(outcome.newSession.deviceId).toBe('tablet-new')
  })

  it('never changes shares or unlocks the vault (PRM-640 rules 2 and 5)', () => {
    const outcome = recoverAccount(input())
    expect(outcome.kind).toBe('recovered')
    if (outcome.kind !== 'recovered') return
    expect(outcome.sharesChanged).toBe(false)
    expect(outcome.vaultUnlocked).toBe(false)
  })
})

describe('permission set and shares', () => {
  it('the permission set after recovery equals the set before the loss (PRM-640 rule 7)', () => {
    const before = ['content.read', 'comments.write', 'share.view']
    const after = ['share.view', 'content.read', 'comments.write']
    expect(permissionSetEqual(before, after)).toBe(true)
    expect(permissionSetEqual(before, [...after, 'role.change'])).toBe(false)
  })

  it('lists shares made from the lost device in the last 24 hours for confirmation (PRM-645 rules 3 and 7)', () => {
    const shares = [
      { id: 'sh-1', itemId: 'i', granteeId: 'g', createdFromDeviceId: 'phone-old', createdAt: NOW - 20 * 60 * 60 * 1000 },
      { id: 'sh-2', itemId: 'i', granteeId: 'g', createdFromDeviceId: 'laptop', createdAt: NOW - 60 * 1000 },
    ]
    expect(recentSharesToConfirm(shares, 'phone-old', NOW).map((s) => s.id)).toEqual(['sh-1'])
  })
})

describe('recovery record', () => {
  it('holds the route, step times and outcome, and no secret fields (PRM-647 rules 1 and 2)', () => {
    const outcome = recoverAccount(input())
    const record = recoveryRecord(input(), { identify: NOW - 1000, sign_in: NOW }, outcome)
    expect(record).toEqual({
      recoveryId: 'rec-1',
      accountId: 'acc-1',
      route: 'address',
      stepTimes: { identify: NOW - 1000, sign_in: NOW },
      outcome: 'recovered',
      revokedCount: 2,
    })
    expect(Object.keys(record)).not.toContain('password')
  })
})
