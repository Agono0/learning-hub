/**
 * Proof screen helpers (PRM-351): one badge per state, the line under each action, attempts shown
 * only once one is used, and destructive actions marked apart from the rest.
 */
import { describe, expect, it } from 'vitest'
import {
  STEP_UP_METHODS,
  actionLabelKey,
  attemptsNote,
  decisionLine,
  decisionTone,
  isDestructive,
  isLockedNow,
  methodInputType,
  methodLabelKey,
} from '../src/lib/step-up-controller'
import type { StepUpDecision } from '@learning-hub/core/auth/index'

const decision = (over: Partial<StepUpDecision>): StepUpDecision => ({
  required: true,
  allowed: false,
  reason: 'no_proof',
  minutesLeft: null,
  lockedUntil: null,
  attemptsLeft: 3,
  ...over,
})

describe('tone', () => {
  it('reads a fresh proof as allowed', () => {
    expect(decisionTone(decision({ allowed: true, reason: null, minutesLeft: 4 }))).toBe('allowed')
  })

  it('reads a lock before anything else', () => {
    expect(
      decisionTone(decision({ reason: 'locked', lockedUntil: '2026-06-30T12:30:00.000Z' })),
    ).toBe('locked')
  })

  it('tells an expired proof apart from one that never existed', () => {
    expect(decisionTone(decision({ reason: 'stale_proof' }))).toBe('stale')
    expect(decisionTone(decision({ reason: 'no_proof' }))).toBe('needs')
  })
})

describe('lines', () => {
  it('says how long the proof holds', () => {
    expect(decisionLine(decision({ allowed: true, reason: null, minutesLeft: 3 }), '')).toEqual({
      key: 'stepup.state.allowed',
      params: { n: 3 },
    })
  })

  it('names the time the lock ends', () => {
    expect(decisionLine(decision({ reason: 'locked' }), '12:30')).toEqual({
      key: 'stepup.state.locked',
      params: { time: '12:30' },
    })
  })

  it('asks for proof when none exists', () => {
    expect(decisionLine(decision({}), '')).toEqual({ key: 'stepup.state.needs' })
  })

  it('shows the attempts only after one is used', () => {
    expect(attemptsNote(decision({}))).toBeNull()
    expect(attemptsNote(decision({ attemptsLeft: 2 }))).toEqual({ key: 'stepup.attempts', n: 2 })
    expect(attemptsNote(decision({ attemptsLeft: 0, reason: 'locked' }))).toEqual({
      key: 'stepup.attempts',
      n: 0,
    })
    expect(attemptsNote(decision({ required: false, allowed: true }))).toBeNull()
  })
})

describe('names', () => {
  it('names each action and marks the destructive ones', () => {
    expect(actionLabelKey('data.export')).toBe('stepup.action.data.export')
    expect(isDestructive('workspace.delete')).toBe(true)
    expect(isDestructive('ownership.transfer')).toBe(true)
    expect(isDestructive('data.export')).toBe(false)
  })

  it('offers passkey first and boxes the code by method', () => {
    expect(STEP_UP_METHODS[0]).toBe('passkey')
    expect(methodLabelKey('second-factor')).toBe('stepup.method.second-factor')
    expect(methodInputType('password')).toBe('password')
    expect(methodInputType('passkey')).toBe('text')
  })

  it('reports a lock from the decision', () => {
    expect(isLockedNow(decision({ reason: 'locked' }))).toBe(true)
    expect(isLockedNow(decision({}))).toBe(false)
  })
})
