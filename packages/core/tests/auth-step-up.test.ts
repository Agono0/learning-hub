/**
 * Step-up proofs (PRM-351): one constant lists the actions, a proof lasts five minutes and only
 * for its action, three failures lock the action rather than the session, and a stale proof is
 * refused. A fake clock throughout.
 */
import { describe, expect, it } from 'vitest'
import {
  STEP_UP_ACTIONS,
  STEP_UP_LOCK_MINUTES,
  STEP_UP_MAX_FAILURES,
  STEP_UP_MINUTES,
  isStepUpAction,
  proofIsFresh,
  proofMinutesLeft,
  recordStepUpFailure,
  requiresStepUp,
  stepUpDecision,
  stepUpPromptKey,
  type StepUpFailure,
  type StepUpProof,
} from '../src/auth/step-up'

const NOW = Date.parse('2026-06-30T12:00:00.000Z')
const MIN = 60_000
const at = (msAgo: number) => new Date(NOW - msAgo).toISOString()

const proof = (over: Partial<StepUpProof> = {}): StepUpProof => ({
  sessionId: 's1',
  action: 'workspace.delete',
  method: 'password',
  at: at(MIN),
  ...over,
})

const failure = (over: Partial<StepUpFailure> = {}): StepUpFailure => ({
  sessionId: 's1',
  action: 'workspace.delete',
  at: at(MIN),
  ...over,
})

describe('the list', () => {
  it('holds the listed actions, in one constant, each once', () => {
    expect([...STEP_UP_ACTIONS]).toEqual([
      'sign-in.change',
      'second-factor.change',
      'workspace.delete',
      'data.export',
      'ownership.transfer',
      'token.write',
      'billing.settle',
      'billing.reverse',
      'billing.void',
      'billing.correct',
      // SUB-1: moving the next charge (cancel, pause, uncancel, resume) is a money write with its
      // own proof key, so it is a listed action of its own.
      'billing.subscription',
    ])
    expect(new Set(STEP_UP_ACTIONS).size).toBe(STEP_UP_ACTIONS.length)
  })

  it('needs proof only for the listed actions', () => {
    for (const action of STEP_UP_ACTIONS) expect(requiresStepUp(action)).toBe(true)
    expect(requiresStepUp('page.rename')).toBe(false)
    expect(isStepUpAction('page.rename')).toBe(false)
  })

  it('lets an unlisted action through with no proof', () => {
    expect(
      stepUpDecision({ action: 'page.rename', proofs: [], failures: [], nowMs: NOW }),
    ).toMatchObject({
      required: false,
      allowed: true,
    })
  })

  it('names the action in the prompt shown before the form', () => {
    expect(stepUpPromptKey('workspace.delete')).toBe('stepup.prompt.workspace.delete')
    expect(stepUpPromptKey('page.rename')).toBe('stepup.prompt.none')
  })
})

describe('proofs', () => {
  it('stands for five minutes and then stops', () => {
    expect(STEP_UP_MINUTES).toBe(5)
    expect(proofIsFresh(proof({ at: at(4 * MIN) }), 'workspace.delete', NOW)).toBe(true)
    expect(proofIsFresh(proof({ at: at(6 * MIN) }), 'workspace.delete', NOW)).toBe(false)
  })

  it('counts the minutes left', () => {
    expect(proofMinutesLeft(proof({ at: at(2 * MIN) }), 'workspace.delete', NOW)).toBe(3)
    expect(proofMinutesLeft(proof({ at: at(6 * MIN) }), 'workspace.delete', NOW)).toBeNull()
  })

  it('does not stand for another action', () => {
    expect(proofIsFresh(proof(), 'ownership.transfer', NOW)).toBe(false)
    const decision = stepUpDecision({
      action: 'ownership.transfer',
      proofs: [proof()],
      failures: [],
      nowMs: NOW,
    })
    expect(decision).toMatchObject({ allowed: false, reason: 'no_proof' })
  })

  it('allows the action with a fresh proof and reports the minutes', () => {
    const decision = stepUpDecision({
      action: 'workspace.delete',
      proofs: [proof({ at: at(2 * MIN) })],
      failures: [],
      nowMs: NOW,
    })
    expect(decision).toMatchObject({ required: true, allowed: true, reason: null, minutesLeft: 3 })
  })

  it('refuses a proof from six minutes ago', () => {
    const decision = stepUpDecision({
      action: 'workspace.delete',
      proofs: [proof({ at: at(6 * MIN) })],
      failures: [],
      nowMs: NOW,
    })
    expect(decision).toMatchObject({ allowed: false, reason: 'stale_proof' })
  })

  it('takes the newest proof when several exist', () => {
    const decision = stepUpDecision({
      action: 'workspace.delete',
      proofs: [proof({ at: at(20 * MIN) }), proof({ at: at(1 * MIN) })],
      failures: [],
      nowMs: NOW,
    })
    expect(decision.allowed).toBe(true)
    expect(decision.minutesLeft).toBe(4)
  })
})

describe('failures and the lock', () => {
  it('locks the action on the third failure inside ten minutes, not the session', () => {
    const failures = [
      failure({ at: at(9 * MIN) }),
      failure({ at: at(5 * MIN) }),
      failure({ at: at(MIN) }),
    ]
    const decision = stepUpDecision({
      action: 'workspace.delete',
      proofs: [],
      failures,
      nowMs: NOW,
    })
    expect(decision).toMatchObject({ allowed: false, reason: 'locked', attemptsLeft: 0 })
    expect(decision.lockedUntil).toBe(
      new Date(Date.parse(at(MIN)) + STEP_UP_LOCK_MINUTES * MIN).toISOString(),
    )
    // The session is untouched: a different action still asks for its own proof.
    expect(stepUpDecision({ action: 'data.export', proofs: [], failures, nowMs: NOW }).reason).toBe(
      'no_proof',
    )
  })

  it('unlocks after thirty minutes', () => {
    const failures = [
      failure({ at: at(40 * MIN) }),
      failure({ at: at(35 * MIN) }),
      failure({ at: at(31 * MIN) }),
    ]
    const decision = stepUpDecision({
      action: 'workspace.delete',
      proofs: [],
      failures,
      nowMs: NOW,
    })
    expect(decision.reason).toBe('no_proof')
    expect(decision.lockedUntil).toBeNull()
  })

  it('ignores failures older than the window', () => {
    const failures = [
      failure({ at: at(20 * MIN) }),
      failure({ at: at(15 * MIN) }),
      failure({ at: at(11 * MIN) }),
    ]
    expect(
      stepUpDecision({ action: 'workspace.delete', proofs: [], failures, nowMs: NOW }).reason,
    ).toBe('no_proof')
  })

  it('counts the attempts left and reports the lock when it starts', () => {
    const first = recordStepUpFailure({
      failures: [failure({ at: at(5 * MIN) }), failure({ at: at(3 * MIN) })],
      action: 'workspace.delete',
      sessionId: 's1',
      nowMs: NOW,
    })
    expect(first.failures).toHaveLength(3)
    expect(first.lockedUntil).toBe(new Date(NOW + STEP_UP_LOCK_MINUTES * MIN).toISOString())
    const two = recordStepUpFailure({
      failures: [failure({ at: at(5 * MIN) })],
      action: 'workspace.delete',
      sessionId: 's1',
      nowMs: NOW,
    })
    expect(two.lockedUntil).toBeNull()
    expect(
      stepUpDecision({
        action: 'workspace.delete',
        proofs: [],
        failures: two.failures,
        nowMs: NOW,
      }).attemptsLeft,
    ).toBe(STEP_UP_MAX_FAILURES - 2)
  })
})
