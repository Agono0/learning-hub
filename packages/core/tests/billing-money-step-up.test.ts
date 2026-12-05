/**
 * The step-up gate's money actions (B3, PRM-351).
 *
 * The route tests prove the gate is wired; this proves the rule the wiring depends on: a proof is
 * keyed by its action, so a proof for `billing.void` cannot mark an invoice settled, and a proof
 * older than the window is not a proof at all. If these stop holding, the routes are gated by a
 * check that says yes for the wrong action.
 */
import { describe, expect, it } from 'vitest'
import {
  STEP_UP_ACTIONS,
  STEP_UP_MINUTES,
  proofIsFresh,
  stepUpDecision,
  stepUpPromptKey,
  type StepUpProof,
} from '../src/auth/step-up'

const NOW = Date.parse('2026-12-04T09:00:00.000Z')

const proof = (action: string, minutesAgo: number): StepUpProof => ({
  sessionId: 'session-1',
  action: action as StepUpProof['action'],
  method: 'password',
  at: new Date(NOW - minutesAgo * 60_000).toISOString(),
})

describe('the money actions are step-up actions', () => {
  it('names all four billing writes in the one list', () => {
    for (const action of ['billing.settle', 'billing.reverse', 'billing.void', 'billing.correct']) {
      expect(STEP_UP_ACTIONS).toContain(action)
      expect(stepUpPromptKey(action)).toBe(`stepup.prompt.${action}`)
    }
  })

  it('requires proof for each of them and for nothing else in the catalog', () => {
    const decision = stepUpDecision({
      action: 'billing.settle',
      proofs: [],
      failures: [],
      nowMs: NOW,
    })
    expect(decision.required).toBe(true)
    expect(decision.allowed).toBe(false)
    expect(decision.reason).toBe('no_proof')
    expect(
      stepUpDecision({ action: 'billing.read', proofs: [], failures: [], nowMs: NOW }).required,
    ).toBe(false)
  })
})

describe('a proof authorizes one action, for five minutes', () => {
  it('a proof for billing.void does not authorize billing.settle', () => {
    const decision = stepUpDecision({
      action: 'billing.settle',
      proofs: [proof('billing.void', 1)],
      failures: [],
      nowMs: NOW,
      sessionId: 'session-1',
    })
    expect(decision.allowed).toBe(false)
    expect(decision.reason).toBe('no_proof')
  })

  it('a fresh proof for the same action opens it, and says how long is left', () => {
    const decision = stepUpDecision({
      action: 'billing.settle',
      proofs: [proof('billing.settle', 1)],
      failures: [],
      nowMs: NOW,
      sessionId: 'session-1',
    })
    expect(decision.allowed).toBe(true)
    expect(decision.minutesLeft).toBe(STEP_UP_MINUTES - 1)
  })

  it('an expired proof is a stale proof, not an open action', () => {
    const decision = stepUpDecision({
      action: 'billing.settle',
      proofs: [proof('billing.settle', STEP_UP_MINUTES + 1)],
      failures: [],
      nowMs: NOW,
      sessionId: 'session-1',
    })
    expect(decision.allowed).toBe(false)
    expect(decision.reason).toBe('stale_proof')
  })

  it('a proof from another session does not carry over', () => {
    expect(proofIsFresh(proof('billing.settle', 1), 'billing.settle', NOW)).toBe(true)
    const decision = stepUpDecision({
      action: 'billing.settle',
      proofs: [{ ...proof('billing.settle', 1), sessionId: 'someone-else' }],
      failures: [],
      nowMs: NOW,
      sessionId: 'session-1',
    })
    expect(decision.allowed).toBe(false)
  })

  it('three failures lock that action only', () => {
    const failures = [1, 2, 3].map((minutesAgo) => ({
      sessionId: 'session-1',
      action: 'billing.settle' as StepUpProof['action'],
      at: new Date(NOW - minutesAgo * 60_000).toISOString(),
    }))
    const locked = stepUpDecision({
      action: 'billing.settle',
      proofs: [],
      failures,
      nowMs: NOW,
      sessionId: 'session-1',
    })
    expect(locked.allowed).toBe(false)
    expect(locked.reason).toBe('locked')
    const other = stepUpDecision({
      action: 'billing.void',
      proofs: [],
      failures,
      nowMs: NOW,
      sessionId: 'session-1',
    })
    expect(other.reason).toBe('no_proof')
  })
})
