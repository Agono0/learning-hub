import { describe, expect, it } from 'vitest'
import {
  applyRegrade,
  focusCountLeavesDevice,
  focusLine,
  recordFocusLoss,
  regradeNote,
  releaseEarly,
  resultAccess,
  startFocusCounter,
  summarizeScore,
} from '../src/exam-rules/results'

describe('regrade (ARE-053)', () => {
  const before = [
    { attemptId: 'a1', score: 7, maxScore: 10 },
    { attemptId: 'a2', score: 5, maxScore: 10 },
    { attemptId: 'a3', score: 9, maxScore: 10 },
  ]

  it('reports how many scores changed and keeps the old result', () => {
    const after = new Map([
      ['a1', { score: 8, maxScore: 10 }],
      ['a2', { score: 5, maxScore: 10 }],
    ])
    const r = applyRegrade(before, after)
    expect(r.changed).toBe(1)
    expect(r.unchanged).toBe(2)
    expect(r.attempts[0]).toEqual({
      attemptId: 'a1',
      score: 8,
      maxScore: 10,
      prior: { score: 7, maxScore: 10, reason: 'answer key corrected' },
    })
    expect(r.attempts[1]!.prior).toBeNull()
    expect(r.attempts[2]).toEqual({ attemptId: 'a3', score: 9, maxScore: 10, prior: null })
  })

  it('never touches study state', () => {
    expect(applyRegrade(before, new Map()).touchesStudyState).toBe(false)
  })

  it('treats a changed maximum as a change', () => {
    const r = applyRegrade(before, new Map([['a1', { score: 7, maxScore: 9 }]]))
    expect(r.changed).toBe(1)
  })

  it('shows old and new on the learner note only when changed', () => {
    const r = applyRegrade(before, new Map([['a1', { score: 8, maxScore: 10 }]]))
    expect(regradeNote(r.attempts[0]!)).toEqual({ oldScore: 7, newScore: 8 })
    expect(regradeNote(r.attempts[1]!)).toBeNull()
  })
})

describe('grade visibility timing (ARE-055)', () => {
  it('is visible at once by default', () => {
    expect(resultAccess({ rule: { mode: 'immediate' } }, 0)).toEqual({ visible: true })
  })

  it('stays pending until the release time and names the rule', () => {
    const state = { rule: { mode: 'at' as const, releaseAt: 1000 } }
    expect(resultAccess(state, 999)).toEqual({
      visible: false,
      state: 'results-pending',
      rule: 'at',
      releaseAt: 1000,
    })
    expect(resultAccess(state, 1000)).toEqual({ visible: true })
  })

  it('stays pending under a manual rule until released', () => {
    const state = { rule: { mode: 'manual' as const } }
    expect(resultAccess(state, 5)).toMatchObject({ visible: false, rule: 'manual' })
  })

  it('logs an early release once', () => {
    const state = { rule: { mode: 'manual' as const } }
    const first = releaseEarly(state, 'a1', 't1', 50)
    expect(first.log).toEqual({ attemptId: 'a1', by: 't1', at: 50 })
    expect(resultAccess(first.state, 60)).toEqual({ visible: true })
    expect(releaseEarly(first.state, 'a1', 't1', 70).log).toBeNull()
  })

  it('does not log a release for a result that is already visible', () => {
    expect(releaseEarly({ rule: { mode: 'immediate' } }, 'a1', 't1', 1).log).toBeNull()
  })
})

describe('focus loss (ARE-034)', () => {
  it('counts only while counting is on', () => {
    let c = startFocusCounter(true)
    c = recordFocusLoss(recordFocusLoss(c))
    expect(focusLine(c)).toEqual({ kind: 'count', losses: 2 })
    const off = recordFocusLoss(startFocusCounter(false))
    expect(off.losses).toBe(0)
    expect(focusLine(off)).toEqual({ kind: 'off' })
  })

  it('never leaves the device', () => {
    expect(focusCountLeavesDevice()).toBe(false)
  })
})

describe('zero-score edge cases (ARE-059)', () => {
  it('has no percent for an exam without questions', () => {
    expect(summarizeScore(0, 0, 0)).toEqual({ kind: 'no-questions' })
    expect(summarizeScore(3, Number.NaN, 2)).toEqual({ kind: 'no-questions' })
  })

  it('scores an all-blank exam as zero', () => {
    expect(summarizeScore(0, 20, 0)).toEqual({ kind: 'unanswered', percent: 0 })
  })

  it('rounds to one decimal and clamps negative marking at zero', () => {
    expect(summarizeScore(7, 9, 9)).toEqual({ kind: 'scored', percent: 77.8 })
    expect(summarizeScore(-2, 10, 5)).toEqual({ kind: 'scored', percent: 0 })
    expect(summarizeScore(12, 10, 5)).toEqual({ kind: 'scored', percent: 100 })
  })
})
