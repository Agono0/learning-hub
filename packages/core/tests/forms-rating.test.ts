/**
 * The rating field (RSF-001, spec 14.104).
 *
 * The cases that decide behaviour: one whole point of a stated scale and
 * nothing else, an answer that keeps the scale it was given on, a summary that
 * never shows an average alone, and an export that carries numbers rather than
 * glyphs.
 */
import { describe, expect, it } from 'vitest'
import { FormError } from '../src/forms/model'
import type { FormField } from '../src/forms/fields'
import {
  RATING_SCALES,
  assertRatingRules,
  assertRatingScale,
  ratingAnswer,
  ratingExportCell,
  ratingExportHeader,
  ratingPoints,
  ratingPosition,
  ratingSpec,
  ratingSummary,
  readRatingAnswer,
} from '../src/forms/rating'
import { validateSubmission } from '../src/forms/validate'

const spec = ratingSpec({ scale: 5, shape: 'stars' })!

const field = (rules: FormField['rules']): FormField => ({
  id: 'f-rating',
  formId: 'form-1',
  propertyId: 'p-rating',
  propertyType: 'number',
  label: 'How was it',
  help: '',
  required: false,
  readOnly: false,
  position: 0,
  sectionId: null,
  defaultValue: null,
  rules,
})

const property = {
  id: 'p-rating',
  name: 'How was it',
  type: 'number' as const,
  config: {},
  position: 'a',
  deletedAt: null,
}

describe('the scale (RSF-001 rules 1 to 3)', () => {
  it('is three to ten whole points', () => {
    expect(assertRatingScale(RATING_SCALES.min)).toBe(3)
    expect(assertRatingScale(10)).toBe(10)
    for (const bad of [2, 11, 5.5]) expect(() => assertRatingScale(bad)).toThrow(FormError)
  })

  it('lists every point low to high, with no zero and no half step', () => {
    expect(ratingPoints(spec)).toEqual([1, 2, 3, 4, 5])
    expect(ratingPoints(spec)).not.toContain(0)
    expect(() => ratingAnswer(spec, 0)).toThrow(FormError)
    expect(() => ratingAnswer(spec, 2.5)).toThrow(FormError)
    expect(() => ratingAnswer(spec, 6)).toThrow(FormError)
  })

  it('refuses a shape or an end label without a scale', () => {
    expect(() => assertRatingRules({ shape: 'stars' })).toThrow(FormError)
    expect(() => assertRatingRules({ scale: 5, shape: 'pie' as never })).toThrow(FormError)
    expect(() => assertRatingRules({ scale: 5, lowLabel: 'x'.repeat(41) })).toThrow(FormError)
    expect(() =>
      assertRatingRules({ scale: 5, shape: 'bar', lowLabel: 'bad', highLabel: 'good' }),
    ).not.toThrow()
  })

  it('treats a number field without a scale as a plain number', () => {
    expect(ratingSpec({ min: 0, max: 10 })).toBeNull()
    expect(ratingSpec({ scale: 7 })?.scale).toBe(7)
  })
})

describe('the answer (RSF-001 rules 3 and 4)', () => {
  it('stores the point with the scale it was given on', () => {
    expect(ratingAnswer(spec, 4)).toEqual({ rating: 4, scale: 5 })
  })

  it('keeps an answer readable after the scale changes', () => {
    const fiveStar = ratingAnswer(spec, 4)
    const tenPoint = ratingSpec({ scale: 10 })!
    // The stored answer still says five: a 4 on five is not a 4 on ten.
    expect(readRatingAnswer(fiveStar)).toEqual({ rating: 4, scale: 5 })
    expect(ratingPosition(fiveStar)).toBe(4)
    expect(tenPoint.scale).toBe(10)
  })

  it('refuses a value that is not a whole point of a real scale', () => {
    expect(readRatingAnswer(4)).toBeNull()
    expect(readRatingAnswer({ rating: 0, scale: 5 })).toBeNull()
    expect(readRatingAnswer({ rating: 6, scale: 5 })).toBeNull()
    expect(readRatingAnswer({ rating: 4, scale: 12 })).toBeNull()
    expect(readRatingAnswer({ rating: 4.5, scale: 5 })).toBeNull()
  })

  it('accepts one point of the field scale and refuses another scale', () => {
    const current = validateSubmission([field({ scale: 5 })], [property], {
      'f-rating': { rating: 4, scale: 5 },
    })
    expect(current.ok).toBe(true)
    expect(current.values['f-rating']).toEqual({ rating: 4, scale: 5 })

    const stale = validateSubmission([field({ scale: 5 })], [property], {
      'f-rating': { rating: 4, scale: 10 },
    })
    expect(stale.ok).toBe(false)
    expect(stale.errors['f-rating'].code).toBe('rating_scale')

    const notARating = validateSubmission([field({ scale: 5 })], [property], { 'f-rating': 4 })
    expect(notARating.ok).toBe(false)
    expect(notARating.errors['f-rating'].code).toBe('not_rating')
  })
})

describe('the summary (RSF-001 rule 5)', () => {
  it('pairs the average with the count and the distribution', () => {
    const summary = ratingSummary(spec, [
      { rating: 5, scale: 5 },
      { rating: 5, scale: 5 },
      { rating: 4, scale: 5 },
      { rating: 1, scale: 5 },
    ])
    expect(summary.count).toBe(4)
    expect(summary.average).toBeCloseTo(3.75, 5)
    expect(summary.distribution.map((b) => b.count)).toEqual([1, 0, 0, 1, 2])
    expect(summary.distribution.map((b) => b.share)).toEqual([0.25, 0, 0, 0.25, 0.5])
  })

  it('counts only the answers given on the current scale', () => {
    const summary = ratingSummary(spec, [
      { rating: 4, scale: 10 },
      { rating: 2, scale: 5 },
    ])
    expect(summary.count).toBe(1)
    expect(summary.average).toBe(2)
  })

  it('says nothing at all rather than an average of zero', () => {
    const empty = ratingSummary(spec, [])
    expect(empty.count).toBe(0)
    expect(empty.average).toBeNull()
    expect(empty.distribution.every((b) => b.share === 0)).toBe(true)
  })
})

describe('the export (RSF-001 rule 7)', () => {
  it('carries the scale in the header and the number in the cell', () => {
    expect(ratingExportHeader('How was it', spec)).toBe('How was it (out of 5)')
    expect(ratingExportCell({ rating: 4, scale: 5 })).toBe(4)
    expect(ratingExportCell(undefined)).toBe('')
    expect(String(ratingExportCell({ rating: 3, scale: 5 }))).not.toMatch(/★/)
  })
})
