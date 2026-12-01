/**
 * PLAT-1040 — arena settlement. The statuses are read from the shipped handler's comments and
 * codes; the rules here are the ones the suite pins: settle only against the dealt run, recompute
 * the reward, settle exactly once.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  isIdenticalReplay,
  recomputeReward,
  refusalFor,
  refusalStatus,
  trustsClientReward,
} from '../src/platform-arena-settlement'

const arena = readFileSync(
  new URL('../../../apps/web/src/server/handlers/arena/route.ts', import.meta.url),
  'utf8',
)

const dealt = ['c1', 'c2', 'c3']

describe('the shipped handler uses these statuses', () => {
  it('400 for invented cards, 404 for unknown runs, 409 for in-progress and altered logs', () => {
    expect(arena).toContain('ApiError(404')
    expect(arena).toContain('400')
    expect(arena).toContain('409')
    expect(refusalStatus('not-in-queue')).toBe(400)
    expect(refusalStatus('not-found')).toBe(404)
    expect(refusalStatus('in-progress')).toBe(409)
    expect(refusalStatus('altered-log')).toBe(409)
  })
})

describe('only the dealt queue settles (rules 1-2)', () => {
  it('rejects an invented card and a repeated card', () => {
    expect(
      refusalFor({ dealt, reported: ['c1', 'c9'], settled: false, claimInProgress: false }),
    ).toBe('not-in-queue')
    expect(
      refusalFor({ dealt, reported: ['c1', 'c1'], settled: false, claimInProgress: false }),
    ).toBe('not-in-queue')
  })

  it('accepts a subset of the dealt queue', () => {
    expect(
      refusalFor({ dealt, reported: ['c1', 'c3'], settled: false, claimInProgress: false }),
    ).toBeNull()
  })

  it('a fresh claim in progress is 409', () => {
    expect(refusalFor({ dealt, reported: ['c1'], settled: false, claimInProgress: true })).toBe(
      'in-progress',
    )
  })
})

describe('exactly once (rule 4)', () => {
  it('an identical replay is recognised and minted once', () => {
    const req = {
      dealt,
      reported: ['c1', 'c2'],
      settled: true,
      claimInProgress: false,
      previousLog: ['c1', 'c2'],
    }
    expect(isIdenticalReplay(req)).toBe(true)
    expect(refusalFor(req)).toBeNull()
  })

  it('an altered log on a settled run is refused', () => {
    const req = {
      dealt,
      reported: ['c1', 'c3'],
      settled: true,
      claimInProgress: false,
      previousLog: ['c1', 'c2'],
    }
    expect(isIdenticalReplay(req)).toBe(false)
    expect(refusalFor(req)).toBe('altered-log')
  })
})

describe('the reward is recomputed, never read from the client (rules 3 and 5)', () => {
  it('counts only correct cards in the reported log', () => {
    expect(recomputeReward(['c1', 'c2'], ['c1'])).toEqual({ coins: 5, xp: 10, correct: 1 })
    expect(recomputeReward([], ['c1'])).toEqual({ coins: 0, xp: 0, correct: 0 })
  })

  it('a client-asserted reward is never trusted', () => {
    expect(trustsClientReward()).toBe(false)
  })
})
