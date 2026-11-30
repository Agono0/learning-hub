/**
 * Step-up proofs (PRM-351): a proof is stored with the action it was for, the window is five
 * minutes, and three failures inside ten minutes lock that action for thirty minutes while the
 * session stays usable. A fake clock throughout.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  checkStepUp,
  clearStepUpFailures,
  initDb,
  listStepUpProofs,
  recordStepUpFailure,
  recordStepUpProof,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const NOW = '2026-06-30T12:00:00.000Z'
const MIN = 60_000
const at = (msAgo: number) => new Date(Date.parse(NOW) - msAgo).toISOString()

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-step-up-')), 's.db') })
})

describe('proofs', () => {
  it('stores a proof with the action it was for', () => {
    recordStepUpProof(
      { sessionId: 's1', action: 'workspace.delete', method: 'password' },
      { db, now: NOW },
    )
    const proofs = listStepUpProofs('s1', { db })
    expect(proofs).toHaveLength(1)
    expect(proofs[0]).toMatchObject({
      sessionId: 's1',
      action: 'workspace.delete',
      method: 'password',
      at: NOW,
    })
  })

  it('lets the action through while the proof is fresh', () => {
    const decision = checkStepUp({ sessionId: 's1', action: 'workspace.delete' }, { db, now: NOW })
    expect(decision).toMatchObject({ required: true, allowed: true, minutesLeft: 5 })
  })

  it('refuses the action once five minutes have passed', () => {
    const decision = checkStepUp(
      { sessionId: 's1', action: 'workspace.delete' },
      { db, now: at(-6 * MIN) },
    )
    expect(decision).toMatchObject({ allowed: false, reason: 'stale_proof' })
  })

  it('does not let the proof cover a different action', () => {
    const decision = checkStepUp({ sessionId: 's1', action: 'data.export' }, { db, now: NOW })
    expect(decision).toMatchObject({ allowed: false, reason: 'no_proof' })
  })

  it('asks nothing of an action that is not on the list', () => {
    const decision = checkStepUp({ sessionId: 's1', action: 'page.rename' }, { db, now: NOW })
    expect(decision).toMatchObject({ required: false, allowed: true })
  })
})

describe('failures', () => {
  it('counts the attempts down and locks on the third', () => {
    const first = recordStepUpFailure(
      { sessionId: 's2', action: 'data.export' },
      { db, now: at(4 * MIN) },
    )
    expect(first.lockedUntil).toBeNull()
    expect(first.attemptsLeft).toBe(2)
    recordStepUpFailure({ sessionId: 's2', action: 'data.export' }, { db, now: at(2 * MIN) })
    const third = recordStepUpFailure({ sessionId: 's2', action: 'data.export' }, { db, now: NOW })
    expect(third.attemptsLeft).toBe(0)
    expect(third.lockedUntil).toBe(new Date(Date.parse(NOW) + 30 * MIN).toISOString())
  })

  it('locks the action and not the session', () => {
    expect(checkStepUp({ sessionId: 's2', action: 'data.export' }, { db, now: NOW })).toMatchObject(
      {
        allowed: false,
        reason: 'locked',
      },
    )
    expect(
      checkStepUp({ sessionId: 's2', action: 'workspace.delete' }, { db, now: NOW }).reason,
    ).not.toBe('locked')
  })

  it('unlocks after thirty minutes', () => {
    const decision = checkStepUp(
      { sessionId: 's2', action: 'data.export' },
      { db, now: at(-31 * MIN) },
    )
    expect(decision.reason).toBe('no_proof')
    expect(decision.attemptsLeft).toBe(3)
  })

  it('forgets failures older than the window', () => {
    recordStepUpFailure({ sessionId: 's3', action: 'token.write' }, { db, now: at(40 * MIN) })
    recordStepUpFailure({ sessionId: 's3', action: 'token.write' }, { db, now: at(35 * MIN) })
    const decision = checkStepUp(
      { sessionId: 's3', action: 'token.write' },
      { db, now: at(20 * MIN) },
    )
    expect(decision.reason).toBe('no_proof')
    expect(decision.attemptsLeft).toBe(3)
  })

  it('clears the count after a success', () => {
    recordStepUpFailure({ sessionId: 's4', action: 'sign-in.change' }, { db, now: NOW })
    recordStepUpFailure({ sessionId: 's4', action: 'sign-in.change' }, { db, now: NOW })
    clearStepUpFailures({ sessionId: 's4', action: 'sign-in.change' }, { db })
    const decision = checkStepUp({ sessionId: 's4', action: 'sign-in.change' }, { db, now: NOW })
    expect(decision.attemptsLeft).toBe(3)
  })

  it('refuses a failure with no session', () => {
    expect(() =>
      recordStepUpFailure({ sessionId: '', action: 'data.export' }, { db, now: NOW }),
    ).toThrow()
  })
})
