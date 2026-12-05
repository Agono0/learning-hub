/** Ratings (SOC-403 rules 5 and 6): bounded, correctable for seven days, and only an aggregate. */
import { describe, expect, it } from 'vitest'
import {
  RATING_COMMENT_MAX,
  RATING_EDIT_WINDOW_MS,
  aggregateRating,
  canEditRating,
  canRateAt,
  validateRating,
} from '../src/tutoring/ratings'

describe('validateRating', () => {
  it('takes 1 to 5 and refuses anything outside it', () => {
    expect(validateRating({ score: 1 })).toBeNull()
    expect(validateRating({ score: 5 })).toBeNull()
    expect(validateRating({ score: 0 })).toEqual({ code: 'bad_score' })
    expect(validateRating({ score: 6 })).toEqual({ code: 'bad_score' })
    expect(validateRating({ score: 3.5 })).toEqual({ code: 'bad_score' })
  })

  it('bounds the comment at 300 characters, counting characters not bytes', () => {
    expect(validateRating({ score: 4, comment: 'x'.repeat(RATING_COMMENT_MAX) })).toBeNull()
    expect(validateRating({ score: 4, comment: 'x'.repeat(RATING_COMMENT_MAX + 1) })).toEqual({
      code: 'comment_too_long',
    })
    expect(validateRating({ score: 4, comment: 'م'.repeat(RATING_COMMENT_MAX) })).toBeNull()
  })
})

describe('canRateAt', () => {
  it('opens when the session ends and not before', () => {
    const end = 1_000
    expect(canRateAt(end, end - 1)).toBe(false)
    expect(canRateAt(end, end)).toBe(true)
  })
})

describe('canEditRating', () => {
  it('holds the window at seven days from the end, to the millisecond', () => {
    const end = 1_000
    expect(canEditRating(end, end + RATING_EDIT_WINDOW_MS)).toBe(true)
    expect(canEditRating(end, end + RATING_EDIT_WINDOW_MS + 1)).toBe(false)
  })
})

describe('aggregateRating', () => {
  it('shows nothing at one and two ratings, not even a count', () => {
    expect(aggregateRating([])).toBeNull()
    expect(aggregateRating([5])).toBeNull()
    expect(aggregateRating([5, 4])).toBeNull()
  })

  it('shows an average and a count from three ratings up', () => {
    expect(aggregateRating([5, 4, 3])).toEqual({ average: 4, count: 3 })
    expect(aggregateRating([5, 5, 4, 2])).toEqual({ average: 4, count: 4 })
    expect(aggregateRating([1, 2, 2])).toEqual({ average: 1.7, count: 3 })
  })

  it('carries no individual score and no author', () => {
    const aggregate = aggregateRating([5, 4, 3])!
    expect(Object.keys(aggregate).sort()).toEqual(['average', 'count'])
  })
})
