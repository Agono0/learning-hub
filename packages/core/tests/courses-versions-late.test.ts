/** Resubmission versions and the late policy (LMS-093, LMS-094). */
import { describe, expect, it } from 'vitest'
import {
  canResubmit,
  gradedVersionId,
  nextVersionNo,
  resubmissionStatement,
  versionLabel,
  type SubmissionVersion,
} from '../src/courses/versions'
import {
  applyLatePolicy,
  daysLate,
  latePolicyLine,
  policyChangeAllowed,
  policyLockedStatement,
} from '../src/courses/late-policy'

const NOW = Date.UTC(2026, 11, 1, 9, 0)
const DAY = 86_400_000
const version = (
  id: number,
  versionNo: number,
  submittedAt: number,
  graded = false,
): SubmissionVersion => ({
  id,
  versionNo,
  submittedAt,
  graded,
  reference: `REF${id}`,
})

describe('versions', () => {
  it('numbers each submission and grades the latest unless one is marked', () => {
    const one = [version(1, 1, NOW)]
    expect(nextVersionNo(one)).toBe(2)
    expect(gradedVersionId(one)).toBe(1)
    const two = [version(1, 1, NOW), version(2, 2, NOW + DAY)]
    expect(gradedVersionId(two)).toBe(2)
    expect(gradedVersionId([version(1, 1, NOW, true), version(2, 2, NOW + DAY)])).toBe(1)
    expect(versionLabel(two[1]!, 2)).toContain('graded')
    expect(versionLabel(two[0]!, 2)).not.toContain('graded')
    expect(gradedVersionId([])).toBeNull()
  })

  it('allows one resubmission by default and needs a reopen after a grade', () => {
    const one = [version(1, 1, NOW)]
    expect(
      canResubmit({ allowed: true, max: 1, versions: one, graded: false, reopenedAt: null }),
    ).toEqual({
      ok: true,
      versionNo: 2,
    })
    expect(
      canResubmit({
        allowed: true,
        max: 1,
        versions: [version(1, 1, NOW), version(2, 2, NOW + 1)],
        graded: false,
        reopenedAt: null,
      }),
    ).toEqual({ ok: false, reason: 'limit_reached' })
    expect(
      canResubmit({ allowed: false, max: 1, versions: one, graded: false, reopenedAt: null }),
    ).toEqual({
      ok: false,
      reason: 'not_allowed',
    })
    expect(
      canResubmit({ allowed: true, max: 1, versions: one, graded: true, reopenedAt: null }),
    ).toEqual({
      ok: false,
      reason: 'grade_closed',
    })
    expect(
      canResubmit({ allowed: true, max: 1, versions: one, graded: true, reopenedAt: NOW + DAY }),
    ).toMatchObject({ ok: true })
    expect(resubmissionStatement(true, 1)).toContain('once more')
    expect(resubmissionStatement(false, 0)).toContain('no resubmission')
  })
})

describe('the late policy', () => {
  it('states the policy before the deadline, in the learner zone', () => {
    expect(latePolicyLine({ kind: 'none' }, 'Africa/Cairo', 'en')).toBe(
      'There is no penalty for late work.',
    )
    expect(
      latePolicyLine({ kind: 'deduct_per_day', deductionPerDay: 2 }, 'Africa/Cairo', 'en'),
    ).toContain('2 points')
    expect(latePolicyLine({ kind: 'cutoff', cutoffAt: NOW + DAY }, 'Africa/Cairo', 'en')).toContain(
      'Africa/Cairo',
    )
    expect(latePolicyLine({ kind: 'feedback_only' }, 'Africa/Cairo', 'en')).toContain('no points')
  })

  it('applies no penalty, a deduction with the arithmetic, a cut off, or feedback only', () => {
    expect(
      applyLatePolicy({
        policy: { kind: 'none' },
        pointsMax: 20,
        dueAt: NOW,
        submittedAt: NOW + 1,
      }),
    ).toEqual({ accepted: true, late: true })
    const deducted = applyLatePolicy({
      policy: { kind: 'deduct_per_day', deductionPerDay: 2, rounding: 'round' },
      pointsMax: 20,
      dueAt: NOW,
      submittedAt: NOW + 2 * DAY + 1,
    })
    expect(deducted).toMatchObject({ accepted: true, deduction: 6, pointsAfter: 14, daysLate: 3 })
    expect((deducted as { arithmetic: string }).arithmetic).toBe('20 points - 3 days x 2 = 14')
    expect(
      applyLatePolicy({
        policy: { kind: 'cutoff', cutoffAt: NOW + DAY },
        pointsMax: 20,
        dueAt: NOW,
        submittedAt: NOW + 2 * DAY,
      }),
    ).toEqual({ accepted: false, reason: 'cutoff', cutoffAt: NOW + DAY })
    expect(
      applyLatePolicy({
        policy: { kind: 'feedback_only' },
        pointsMax: 20,
        dueAt: NOW,
        submittedAt: NOW + DAY,
      }),
    ).toEqual({ accepted: true, late: true, ungraded: true })
  })

  it('counts from the stored times, and an extension moves the due time', () => {
    expect(daysLate(NOW, NOW)).toBe(0)
    expect(daysLate(NOW, NOW + 1)).toBe(1)
    expect(daysLate(NOW, NOW + DAY + 1)).toBe(2)
    expect(
      applyLatePolicy({
        policy: { kind: 'deduct_per_day', deductionPerDay: 5 },
        pointsMax: 20,
        dueAt: NOW,
        submittedAt: NOW + DAY,
        extensionDueAt: NOW + DAY,
      }),
    ).toEqual({ accepted: true, late: false })
    expect(policyChangeAllowed(0)).toBe(true)
    expect(policyChangeAllowed(1)).toBe(false)
    expect(policyLockedStatement()).toContain('fixed')
  })
})
