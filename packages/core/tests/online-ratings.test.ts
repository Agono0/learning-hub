/**
 * Ratings that resist manipulation (spec 07.03 MKT-203): install gate, one per key, the documented
 * Bayesian average, a two year window and a burst that is flagged rather than dropped.
 */
import { describe, expect, it } from 'vitest'
import {
  applyRating,
  bayesScore,
  burstReport,
  countedRatings,
  distribution,
  PRIOR_MEAN,
  PRIOR_WEIGHT,
  RATING_TTL_MS,
  ratingProblem,
  type Rating,
} from '../src/online/ratings'

const now = 1_700_000_000_000

function rating(over: Partial<Rating> = {}): Rating {
  return {
    itemId: 'item-1',
    keyId: 'key-1',
    value: 5,
    createdAt: now,
    updatedAt: now,
    keyCreatedAt: now - 10 * 24 * 60 * 60 * 1000,
    ...over,
  }
}

const base = {
  itemId: 'item-1',
  raterKey: 'key-2',
  authorKey: 'key-a',
  installed: true,
  value: 4,
}

describe('who may rate (MKT-203 rules 1 to 3)', () => {
  it('needs a prior install', () => {
    expect(ratingProblem({ ...base, installed: false })).toBe('not_installed')
    expect(ratingProblem(base)).toBeNull()
  })

  it('takes whole stars from one to five only', () => {
    expect(ratingProblem({ ...base, value: 0 })).toBe('bad_value')
    expect(ratingProblem({ ...base, value: 6 })).toBe('bad_value')
    expect(ratingProblem({ ...base, value: 4.5 })).toBe('bad_value')
  })

  it('refuses the author and the author of the origin it remixes', () => {
    expect(ratingProblem({ ...base, raterKey: 'key-a' })).toBe('own_item')
    expect(ratingProblem({ ...base, originAuthorKey: 'key-2' })).toBe('own_remix')
  })
})

describe('replacing a rating (MKT-203 rule 2)', () => {
  it('keeps one row per key and moves the update time', () => {
    const first = applyRating(
      [],
      { itemId: 'item-1', keyId: 'key-1', value: 3, keyCreatedAt: now },
      now,
    )
    const second = applyRating(
      first,
      { itemId: 'item-1', keyId: 'key-1', value: 5, keyCreatedAt: now },
      now + 1000,
    )
    expect(second).toHaveLength(1)
    expect(second[0]).toMatchObject({ value: 5, createdAt: now, updatedAt: now + 1000 })
  })
})

describe('the score (MKT-203 rules 4, 5)', () => {
  it('uses the documented prior of 3.5 with weight 10', () => {
    expect(PRIOR_MEAN).toBe(3.5)
    expect(PRIOR_WEIGHT).toBe(10)
    expect(bayesScore([], now)).toBe(3.5)
    expect(bayesScore([rating({ value: 5 }), rating({ keyId: 'k2', value: 5 })], now)).toBeCloseTo(
      (3.5 * 10 + 10) / 12,
      6,
    )
  })

  it('keeps two five-star ratings below a well rated item with two hundred', () => {
    const fresh = [rating({ value: 5 }), rating({ keyId: 'k2', value: 5 })]
    const established = Array.from({ length: 200 }, (_, i) =>
      rating({ keyId: `k${i}`, value: i % 10 === 0 ? 4 : 5 }),
    )
    expect(bayesScore(established, now)).toBeGreaterThan(bayesScore(fresh, now))
  })

  it('leaves out ratings older than two years but keeps them in the history', () => {
    const old = rating({ updatedAt: now - RATING_TTL_MS - 1, value: 1 })
    const kept = rating({ keyId: 'k2', value: 5 })
    expect(countedRatings([old, kept], now)).toEqual([kept])
    expect(bayesScore([old, kept], now)).toBeCloseTo((3.5 * 10 + 5) / 11, 6)
  })
})

describe('the shape of the ratings (MKT-203 rules 6, 7)', () => {
  it('counts each star for the distribution', () => {
    const ratings = [
      rating({ value: 5 }),
      rating({ keyId: 'k2', value: 5 }),
      rating({ keyId: 'k3', value: 2 }),
    ]
    expect(distribution(ratings)).toEqual({ 1: 0, 2: 1, 3: 0, 4: 0, 5: 2 })
  })

  it('flags a burst from keys younger than a day without dropping it', () => {
    const fresh = Array.from({ length: 3 }, (_, i) =>
      rating({ keyId: `new-${i}`, keyCreatedAt: now - 60_000 }),
    )
    const burst = burstReport(fresh, now)
    expect(burst).toMatchObject({ flagged: true, newKeys: 3 })
    expect(burst.recent).toHaveLength(3)
    expect(burstReport([rating()], now).flagged).toBe(false)
  })
})
