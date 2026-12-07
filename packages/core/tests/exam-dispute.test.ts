/**
 * The dispute state machine (spec 24/14 ARE-166 to ARE-173, 24.38 ARE-330, 24.60, 24.74, 24.85).
 * One case per rule: what may open, what may decide, what a decision does to a score, and the
 * transitions that must be refused with their own code.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_APPEAL_WINDOW_DAYS,
  FLAG_KINDS,
  appealWindowState,
  applyAction,
  extendAppealWindow,
  flagQuestion,
  latestDecision,
  openDispute,
  resultAppealState,
  scoreEffect,
  summarizeDisputes,
  type Dispute,
  type DisputeDecision,
} from '../src/exam-profiles/dispute'

const DAY = 86_400_000
const T0 = Date.UTC(2026, 11, 1, 9, 0, 0)
const CARDS = [1, 2, 3]

const learner = { role: 'learner' as const, id: 'learner-1' }
const grader = { role: 'grader' as const, id: 'grader-1' }
const secondGrader = { role: 'grader' as const, id: 'grader-2' }

function opened(over: Partial<Parameters<typeof openDispute>[0]> = {}): Dispute {
  const result = openDispute({
    attemptId: 7,
    attemptStatus: 'submitted',
    cardIds: CARDS,
    cardId: 2,
    reason: 'The key says 12 but the table on page 3 says 14.',
    creditBefore: 0,
    publishedAtMs: T0,
    actor: learner,
    nowMs: T0 + DAY,
    ...over,
  })
  if (!result.ok) throw new Error(`expected an open dispute, got ${result.code}`)
  return result.dispute
}

function decided(
  over: { outcome?: 'upheld' | 'rejected' | 'partially_upheld'; credit?: number } = {},
) {
  const result = applyAction(opened(), 'decide', {
    actor: grader,
    outcome: over.outcome ?? 'upheld',
    reason: 'The key was wrong; the table is right.',
    credit: over.credit ?? 1,
    nowMs: T0 + 2 * DAY,
    resultVersionBefore: 1,
  })
  if (!result.ok) throw new Error(`expected a decision, got ${result.code}`)
  return result.dispute
}

describe('ARE-166 flags', () => {
  it('takes each of the three kinds', () => {
    for (const kind of FLAG_KINDS) {
      const result = flagQuestion({
        attemptStatus: 'running',
        cardIds: CARDS,
        cardId: 1,
        kind,
        actor: learner,
        nowMs: T0,
      })
      expect(result.ok).toBe(true)
    }
  })

  it('refuses a kind it does not have', () => {
    const result = flagQuestion({
      attemptStatus: 'running',
      cardIds: CARDS,
      cardId: 1,
      kind: 'angry',
      actor: learner,
      nowMs: T0,
    })
    expect(result).toEqual({ ok: false, code: 'bad_flag_kind' })
  })

  it('refuses a question the paper did not ask', () => {
    const result = flagQuestion({
      attemptStatus: 'running',
      cardIds: CARDS,
      cardId: 99,
      kind: 'unclear',
      actor: learner,
      nowMs: T0,
    })
    expect(result).toEqual({ ok: false, code: 'unknown_question' })
  })

  it('carries no score, so flagging cannot change grading', () => {
    const result = flagQuestion({
      attemptStatus: 'running',
      cardIds: CARDS,
      cardId: 3,
      kind: 'check_later',
      note: '  come back  ',
      actor: learner,
      nowMs: T0,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(Object.keys(result.flag).sort()).toEqual(['at', 'by', 'cardId', 'kind', 'note'])
    expect(result.flag.note).toBe('come back')
  })
})

describe('ARE-167 and ARE-330 opening a dispute', () => {
  it('opens on a closed sitting with a reason', () => {
    const dispute = opened()
    expect(dispute.state).toBe('open')
    expect(dispute.reason).toContain('page 3')
    expect(dispute.creditBefore).toBe(0)
  })

  it('refuses a sitting that is still running, so the key never leaves early', () => {
    const result = openDispute({
      attemptId: 7,
      attemptStatus: 'running',
      cardIds: CARDS,
      cardId: 2,
      reason: 'x',
      creditBefore: 0,
      publishedAtMs: T0,
      actor: learner,
      nowMs: T0 + DAY,
    })
    expect(result).toEqual({ ok: false, code: 'sitting_open' })
  })

  it('refuses an empty reason', () => {
    const result = openDispute({
      attemptId: 7,
      attemptStatus: 'expired',
      cardIds: CARDS,
      cardId: 2,
      reason: '   ',
      creditBefore: 0,
      publishedAtMs: T0,
      actor: learner,
      nowMs: T0 + DAY,
    })
    expect(result).toEqual({ ok: false, code: 'reason_required' })
  })

  it('refuses a second open dispute on a question that already has one', () => {
    const result = openDispute({
      attemptId: 7,
      attemptStatus: 'submitted',
      cardIds: CARDS,
      cardId: 2,
      reason: 'again',
      creditBefore: 0,
      publishedAtMs: T0,
      existing: [opened()],
      actor: learner,
      nowMs: T0 + DAY,
    })
    expect(result).toEqual({ ok: false, code: 'duplicate_open' })
  })

  it('lets a question be disputed again once the first one was withdrawn', () => {
    const withdrawn = applyAction(opened(), 'withdraw', {
      actor: learner,
      outcome: 'rejected',
      reason: 'withdrawn',
      credit: 0,
      nowMs: T0 + DAY,
    })
    expect(withdrawn.ok).toBe(true)
    if (!withdrawn.ok) return
    const result = openDispute({
      attemptId: 7,
      attemptStatus: 'submitted',
      cardIds: CARDS,
      cardId: 2,
      reason: 'second try with the page number',
      creditBefore: 0,
      publishedAtMs: T0,
      existing: [withdrawn.dispute],
      actor: learner,
      nowMs: T0 + 2 * DAY,
    })
    expect(result.ok).toBe(true)
  })

  it('refuses an actor that is not the learner', () => {
    const result = openDispute({
      attemptId: 7,
      attemptStatus: 'submitted',
      cardIds: CARDS,
      cardId: 2,
      reason: 'x',
      creditBefore: 0,
      publishedAtMs: T0,
      actor: grader,
      nowMs: T0 + DAY,
    })
    expect(result).toEqual({ ok: false, code: 'not_the_learner' })
  })
})

describe('ARE-169 and ARE-330 the window', () => {
  it('defaults to the documented number of days', () => {
    const state = appealWindowState(T0, { kind: 'days', days: DEFAULT_APPEAL_WINDOW_DAYS }, [], T0)
    expect(state.state).toBe('open')
    expect(state.daysLeft).toBe(DEFAULT_APPEAL_WINDOW_DAYS)
    expect(state.closesAtMs).toBe(T0 + DEFAULT_APPEAL_WINDOW_DAYS * DAY)
  })

  it('is closed after its last day and the result is locked', () => {
    const state = resultAppealState(T0, { kind: 'days', days: 7 }, [], T0 + 8 * DAY)
    expect(state.state).toBe('closed')
    expect(state.locked).toBe(true)
  })

  it('moves when a teacher extends it', () => {
    const { window, extension } = extendAppealWindow({ kind: 'days', days: 7 }, 3, 'teacher-1', T0)
    expect(extension).toEqual({ days: 3, by: 'teacher-1', at: T0 })
    const state = appealWindowState(T0, window, [extension], T0 + 8 * DAY)
    expect(state.state).toBe('open')
    expect(state.daysLeft).toBe(2)
    // The base window is unchanged, so a second read of it is not the extended one.
    expect(window).toEqual({ kind: 'days', days: 7 })
  })

  it('has no limit when the teacher chose none', () => {
    const state = appealWindowState(T0, { kind: 'none' }, [], T0 + 999 * DAY)
    expect(state).toEqual({ state: 'no_limit', closesAtMs: null, daysLeft: null })
  })

  it('refuses a dispute after the window closed', () => {
    const result = openDispute({
      attemptId: 7,
      attemptStatus: 'submitted',
      cardIds: CARDS,
      cardId: 2,
      reason: 'late',
      creditBefore: 0,
      publishedAtMs: T0,
      window: { kind: 'days', days: 7 },
      actor: learner,
      nowMs: T0 + 8 * DAY,
    })
    expect(result).toEqual({ ok: false, code: 'window_closed' })
  })
})

describe('ARE-170 and ARE-470 deciding', () => {
  it('records who decided, what changed and why', () => {
    const dispute = decided()
    const decision = latestDecision(dispute)
    expect(decision).not.toBeNull()
    expect(decision).toMatchObject({
      outcome: 'upheld',
      credit: 1,
      creditBefore: 0,
      decidedBy: 'grader-1',
      role: 'grader',
      resultVersionBefore: 1,
    })
    expect(decision?.reason).toContain('key was wrong')
  })

  it('refuses a decision with no reason', () => {
    const result = applyAction(opened(), 'decide', {
      actor: grader,
      outcome: 'upheld',
      reason: '  ',
      credit: 1,
      nowMs: T0,
    })
    expect(result).toEqual({ ok: false, code: 'reason_required' })
  })

  it('refuses a credit outside 0 to 1', () => {
    const result = applyAction(opened(), 'decide', {
      actor: grader,
      outcome: 'partially_upheld',
      reason: 'half',
      credit: 1.5,
      nowMs: T0,
    })
    expect(result).toEqual({ ok: false, code: 'bad_credit', params: { min: 0, max: 1 } })
  })

  it('refuses a learner deciding and a grader withdrawing', () => {
    expect(
      applyAction(opened(), 'decide', {
        actor: learner,
        outcome: 'upheld',
        reason: 'I win',
        credit: 1,
        nowMs: T0,
      }),
    ).toEqual({ ok: false, code: 'not_the_grader' })
    expect(
      applyAction(opened(), 'withdraw', {
        actor: grader,
        outcome: 'rejected',
        reason: 'gone',
        credit: 0,
        nowMs: T0,
      }),
    ).toEqual({ ok: false, code: 'not_the_learner' })
  })

  it('claims a dispute before deciding it, and keeps the claim out of the decisions', () => {
    const claimed = applyAction(opened(), 'begin_review', {
      actor: grader,
      outcome: 'rejected',
      reason: '',
      credit: 0,
      nowMs: T0 + DAY,
    })
    expect(claimed.ok).toBe(true)
    if (!claimed.ok) return
    expect(claimed.dispute.state).toBe('in_review')
    expect(claimed.decision).toBeNull()
    expect(claimed.dispute.decisions).toHaveLength(0)
  })

  it('refuses every transition the machine does not have', () => {
    const withdrawn = applyAction(opened(), 'withdraw', {
      actor: learner,
      outcome: 'rejected',
      reason: 'gone',
      credit: 0,
      nowMs: T0,
    })
    if (!withdrawn.ok) throw new Error('withdraw failed')
    expect(
      applyAction(withdrawn.dispute, 'decide', {
        actor: grader,
        outcome: 'upheld',
        reason: 'x',
        credit: 1,
        nowMs: T0,
      }),
    ).toEqual({ ok: false, code: 'illegal_transition' })
    expect(
      applyAction(decided(), 'begin_review', {
        actor: grader,
        outcome: 'upheld',
        reason: 'x',
        credit: 1,
        nowMs: T0,
      }),
    ).toEqual({ ok: false, code: 'illegal_transition' })
  })

  it('never re-decides a decided dispute silently', () => {
    const result = applyAction(decided(), 'decide', {
      actor: grader,
      outcome: 'rejected',
      reason: 'changed my mind',
      credit: 0,
      nowMs: T0 + 3 * DAY,
    })
    expect(result).toEqual({ ok: false, code: 'already_decided' })
  })
})

describe('ARE-552 to ARE-556 appeals', () => {
  function escalated(): Dispute {
    const result = applyAction(decided(), 'escalate', {
      actor: learner,
      outcome: 'upheld',
      reason: 'I disagree with the reason given.',
      credit: 1,
      nowMs: T0 + 3 * DAY,
    })
    if (!result.ok) throw new Error(`escalate failed: ${result.code}`)
    return result.dispute
  }

  it('keeps the first decision readable while the appeal is open', () => {
    const dispute = escalated()
    expect(dispute.state).toBe('escalated')
    expect(dispute.decisions).toHaveLength(1)
    expect(latestDecision(dispute)?.decidedBy).toBe('grader-1')
  })

  it('refuses the same grader as the second reviewer', () => {
    const result = applyAction(escalated(), 'decide', {
      actor: grader,
      outcome: 'upheld',
      reason: 'again',
      credit: 1,
      nowMs: T0 + 4 * DAY,
    })
    expect(result).toEqual({ ok: false, code: 'same_decider' })
  })

  it('takes a second decision from someone else and appends it', () => {
    const result = applyAction(escalated(), 'decide', {
      actor: secondGrader,
      outcome: 'rejected',
      reason: 'The key stands.',
      credit: 0,
      nowMs: T0 + 4 * DAY,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.dispute.state).toBe('decided')
    expect(result.dispute.decisions).toHaveLength(2)
    expect(result.dispute.decisions[1]?.decidedBy).toBe('grader-2')
  })

  it('refuses an appeal from someone who did not open the dispute', () => {
    const result = applyAction(decided(), 'escalate', {
      actor: { role: 'learner', id: 'learner-2' },
      outcome: 'upheld',
      reason: 'not mine',
      credit: 1,
      nowMs: T0 + 3 * DAY,
    })
    expect(result).toEqual({ ok: false, code: 'not_the_learner' })
  })
})

describe('ARE-619 to ARE-622 what a decision does to the score', () => {
  it('writes no new version for a rejection', () => {
    const effect = scoreEffect(decided({ outcome: 'rejected', credit: 0 }))
    expect(effect).toEqual({ regrade: false, decided: true, note: '' })
  })

  it('writes no new version when the credit did not move', () => {
    const effect = scoreEffect(decided({ outcome: 'upheld', credit: 0 }))
    expect(effect.regrade).toBe(false)
  })

  it('asks for a new version when credit moved, and names the question and both credits', () => {
    const effect = scoreEffect(decided({ outcome: 'partially_upheld', credit: 0.5 }))
    expect(effect.regrade).toBe(true)
    expect(effect.note).toContain('Question 2')
    expect(effect.note).toContain('0.5')
  })

  it('counts what a result page has to say', () => {
    const summary = summarizeDisputes([opened(), decided(), decided({ credit: 0 })])
    expect(summary.total).toBe(3)
    expect(summary.open).toBe(1)
    expect(summary.decided).toBe(2)
    expect(summary.regraded).toBe(1)
  })

  it('exposes no mutable path: every function returns a new dispute', () => {
    const before = opened()
    const snapshot = JSON.stringify(before)
    const after = applyAction(before, 'decide', {
      actor: grader,
      outcome: 'upheld',
      reason: 'x',
      credit: 1,
      nowMs: T0,
    })
    expect(after.ok).toBe(true)
    expect(JSON.stringify(before)).toBe(snapshot)
  })
})

describe('the decision shape a regrade is written from', () => {
  it('is the shape the repo stores', () => {
    const decision: DisputeDecision = {
      outcome: 'upheld',
      credit: 1,
      creditBefore: 0,
      reason: 'key was wrong',
      decidedBy: 'grader-1',
      role: 'grader',
      decidedAt: T0,
      resultVersionBefore: 2,
      resultVersionAfter: 3,
    }
    expect(Object.keys(decision).sort()).toEqual([
      'credit',
      'creditBefore',
      'decidedAt',
      'decidedBy',
      'outcome',
      'reason',
      'resultVersionAfter',
      'resultVersionBefore',
      'role',
    ])
  })
})
