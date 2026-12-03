/** Retake rules (ARE-033): the pure verdict and the profile validation. */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import {
  EXAM_PROFILE_PRESETS,
  checkRetake,
  retakePolicyProblem,
  validateExamProfile,
  type ExamProfileDraft,
  type ExamRetakePolicy,
} from '../src/exam-profiles'

const NOW = Date.parse('2026-06-10T12:00:00.000Z')
const H = 3_600_000
const iso = (ms: number) => new Date(ms).toISOString()
const closed = (startedAgoH: number, endedAgoH: number) => ({
  startedAt: iso(NOW - startedAgoH * H),
  submittedAt: iso(NOW - endedAgoH * H),
})

describe('checkRetake: no rule', () => {
  it('allows anything when the policy is absent or unlimited', () => {
    expect(checkRetake(undefined, [closed(1, 0.5)], NOW)).toEqual({ allowed: true })
    expect(checkRetake({ kind: 'unlimited' }, [closed(1, 0.5)], NOW)).toEqual({ allowed: true })
  })

  it('treats a malformed stored policy as unlimited instead of locking the learner out', () => {
    const bad = { kind: 'cooldown', hours: 0 } as ExamRetakePolicy
    expect(checkRetake(bad, [closed(1, 0.5)], NOW)).toEqual({ allowed: true })
  })
})

describe('checkRetake: cooldown', () => {
  const policy: ExamRetakePolicy = { kind: 'cooldown', hours: 6 }

  it('allows the first sitting', () => {
    expect(checkRetake(policy, [], NOW)).toEqual({ allowed: true })
  })

  it('refuses inside the wait and names the minutes left, rounded up', () => {
    // Ended 5 h 30 min 30 s ago: 29.5 min left, so 30.
    const sitting = { startedAt: iso(NOW - 7 * H), submittedAt: iso(NOW - (5.5 * H + 30_000)) }
    expect(checkRetake(policy, [sitting], NOW)).toEqual({
      allowed: false,
      reason: 'cooldown',
      retryAfterMinutes: 30,
    })
  })

  it('allows at the exact end of the wait', () => {
    expect(checkRetake(policy, [closed(8, 6)], NOW)).toEqual({ allowed: true })
  })

  it('runs from the newest closed sitting, whatever order the rows come in', () => {
    const out = checkRetake(policy, [closed(30, 29), closed(3, 2), closed(20, 19)], NOW)
    expect(out).toMatchObject({ allowed: false, retryAfterMinutes: 4 * 60 })
  })

  it('ignores an open sitting, which has no end yet', () => {
    const open = { startedAt: iso(NOW - H), submittedAt: null }
    expect(checkRetake(policy, [open], NOW)).toEqual({ allowed: true })
  })
})

describe('checkRetake: sittings per day', () => {
  const policy: ExamRetakePolicy = { kind: 'max_per_day', perDay: 2 }
  const started = (agoH: number) => ({ startedAt: iso(NOW - agoH * H), submittedAt: null })

  it('allows below the limit', () => {
    expect(checkRetake(policy, [started(3)], NOW)).toEqual({ allowed: true })
  })

  it('refuses at the limit until the oldest sitting in the window leaves it', () => {
    expect(checkRetake(policy, [started(2), started(10)], NOW)).toEqual({
      allowed: false,
      reason: 'max_per_day',
      retryAfterMinutes: 14 * 60,
    })
  })

  it('does not count a sitting started more than 24 hours ago', () => {
    expect(checkRetake(policy, [started(2), started(24.5)], NOW)).toEqual({ allowed: true })
  })

  it('counts open and closed sittings alike', () => {
    expect(checkRetake(policy, [started(1), closed(5, 4)], NOW)).toMatchObject({ allowed: false })
  })

  it('waits for the slot that frees first when over the limit', () => {
    // Three in the window, limit 2: the newest two must age out, so the second oldest governs.
    const out = checkRetake(policy, [started(1), started(5), started(20)], NOW)
    expect(out).toMatchObject({ allowed: false, retryAfterMinutes: 19 * 60 })
  })
})

describe('retake policy validation', () => {
  const draft = (retake?: ExamRetakePolicy): ExamProfileDraft => ({
    nameEn: 'x',
    nameAr: 'س',
    regionTag: 'any',
    language: 'en',
    sourceNote: '',
    config: { ...EXAM_PROFILE_PRESETS[0]!.config, ...(retake ? { retake } : {}) },
  })

  it('accepts no rule, unlimited, and in-range values', () => {
    expect(validateExamProfile(draft())).toEqual([])
    expect(validateExamProfile(draft({ kind: 'unlimited' }))).toEqual([])
    expect(validateExamProfile(draft({ kind: 'cooldown', hours: 24 }))).toEqual([])
    expect(validateExamProfile(draft({ kind: 'max_per_day', perDay: 3 }))).toEqual([])
  })

  it('names the path and code for each bad value', () => {
    const codes = (r: ExamRetakePolicy) =>
      validateExamProfile(draft(r)).map((v) => [v.path, v.code, v.messageKey])
    expect(codes({ kind: 'cooldown', hours: 0 })).toEqual([
      ['config.retake.hours', 'retake_hours_invalid', 'exam.error.retake_hours_invalid'],
    ])
    expect(codes({ kind: 'cooldown', hours: 2.5 })[0]?.[1]).toBe('retake_hours_invalid')
    expect(codes({ kind: 'cooldown', hours: 169 })[0]?.[1]).toBe('retake_hours_invalid')
    expect(codes({ kind: 'max_per_day', perDay: 0 })[0]?.[1]).toBe('retake_per_day_invalid')
    expect(codes({ kind: 'max_per_day', perDay: 51 })[0]?.[1]).toBe('retake_per_day_invalid')
    expect(retakePolicyProblem({ kind: 'unlimited' })).toBeNull()
  })
})

describe('violation messages resolve in both languages', () => {
  // The editor prints `t(messageKey)`. A key the catalog does not hold prints as the raw key.
  const cfg = EXAM_PROFILE_PRESETS[0]!.config
  const bad = (over: Partial<ExamProfileDraft['config']>, name = 'x'): ExamProfileDraft => ({
    nameEn: name,
    nameAr: name,
    regionTag: 'any',
    language: 'en',
    sourceNote: '',
    config: { ...cfg, ...over },
  })
  const drafts = [
    bad({}, ''),
    bad({ sections: [] }),
    bad({ retake: { kind: 'cooldown', hours: 0 } }),
    bad({ retake: { kind: 'max_per_day', perDay: 99 } }),
    bad({ timing: { ...cfg.timing, totalMinutes: 1 } }),
  ]
  it('finds a catalog entry for every violation these drafts raise', () => {
    const violations = drafts.flatMap((d) => validateExamProfile(d))
    expect(violations.length).toBeGreaterThanOrEqual(5)
    for (const locale of ['en', 'ar']) {
      const tr = createTranslator(locale)
      for (const v of violations) {
        expect(tr.t(v.messageKey, v.params), `${locale} ${v.messageKey}`).not.toBe(v.messageKey)
      }
    }
  })
})
