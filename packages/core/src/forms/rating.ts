/**
 * The rating field (RSF-001, spec 14.104).
 *
 * A rating is a number field that carries a stated scale: the owner picks a
 * length of 3 to 10 points and a shape (stars, numbers, or a bar with labeled
 * ends), and the respondent taps one point. It is deliberately not a
 * recommendation score (RSF-002): there is no zero, no half step and no
 * promoter arithmetic anywhere in this module or the surfaces that read it.
 *
 * Two decisions this module owns, so no surface can drift from them:
 *
 * 1. The answer is self-describing. A stored rating keeps the scale it was
 *    given on (`{ rating, scale }`), because a 4 on five stars is not a 4 on
 *    ten, and a later scale edit must never reinterpret an answer already
 *    sent (rule 1).
 * 2. The summary never shows an average alone. It pairs the average with the
 *    answer count and the distribution, because 4.9 over three answers is a
 *    different fact than 4.9 over three hundred (rule 5).
 */
import { FormError } from './model'
import type { FieldRules } from './fields'

/** Scale bounds (rule 1): a rating of three to ten points, whole steps only. */
export const RATING_SCALES = { min: 3, max: 10 } as const

/** The shapes an owner picks once per field (rule 2). */
export const RATING_SHAPES = ['stars', 'numbers', 'bar'] as const
export type RatingShape = (typeof RATING_SHAPES)[number]

/** Longest end label, in characters: "very bad to very good" is a sentence
 * the owner writes, not a paragraph (rule 2). */
export const RATING_LABEL_CHARS = 40

/** The field's stated scale, as the builder saved it. */
export interface RatingSpec {
  scale: number
  shape: RatingShape
  /** Optional owner text at the low end; '' when the owner wrote none. */
  lowLabel: string
  /** Optional owner text at the high end; '' when the owner wrote none. */
  highLabel: string
}

/** One answer: the point, and the scale it belongs to (rule 4). */
export interface RatingAnswer {
  rating: number
  scale: number
}

/** A whole point of a stated scale: 1 to `scale`, no zero and no halves. */
export function assertRatingScale(scale: number): number {
  if (!Number.isInteger(scale) || scale < RATING_SCALES.min || scale > RATING_SCALES.max)
    throw new FormError(
      'bad_rating_scale',
      `A rating scale is ${RATING_SCALES.min} to ${RATING_SCALES.max} whole points`,
    )
  return scale
}

export function assertRatingShape(shape: string): RatingShape {
  if (!(RATING_SHAPES as readonly string[]).includes(shape))
    throw new FormError('bad_rating_shape', `A rating is one of ${RATING_SHAPES.join(', ')}`)
  return shape as RatingShape
}

/**
 * The rating a number field states, or null when the field is a plain number.
 * The scale is the switch: a field without one is not a rating and is
 * validated as an ordinary number.
 */
export function ratingSpec(rules: FieldRules): RatingSpec | null {
  if (rules.scale === undefined) return null
  return {
    scale: assertRatingScale(rules.scale),
    shape: assertRatingShape(rules.shape ?? 'stars'),
    lowLabel: rules.lowLabel ?? '',
    highLabel: rules.highLabel ?? '',
  }
}

/** Validate the rating rules of a number field as the builder saves them. */
export function assertRatingRules(rules: FieldRules): void {
  if (rules.scale === undefined) {
    // The other rating keys are meaningless without a scale, so a stray one is
    // refused rather than silently ignored.
    if (rules.shape !== undefined || rules.lowLabel !== undefined || rules.highLabel !== undefined)
      throw new FormError('bad_rating_shape', 'A rating shape needs a scale')
    return
  }
  assertRatingScale(rules.scale)
  if (rules.shape !== undefined) assertRatingShape(rules.shape)
  for (const label of [rules.lowLabel, rules.highLabel])
    if (label !== undefined && [...label].length > RATING_LABEL_CHARS)
      throw new FormError(
        'bad_rating_label',
        `A rating end label is at most ${RATING_LABEL_CHARS} characters`,
      )
}

/** Every point of a scale, low to high: the row the respondent taps (rule 3). */
export function ratingPoints(spec: RatingSpec): number[] {
  return Array.from({ length: spec.scale }, (_, i) => i + 1)
}

/** The answer for one point of a stated scale. */
export function ratingAnswer(spec: RatingSpec, position: number): RatingAnswer {
  if (!Number.isInteger(position) || position < 1 || position > spec.scale)
    throw new FormError('bad_rating', `A rating is a whole point of 1 to ${spec.scale}`)
  return { rating: position, scale: spec.scale }
}

/** Read a stored value back as a rating, or null when it is not one. */
export function readRatingAnswer(value: unknown): RatingAnswer | null {
  if (typeof value !== 'object' || value === null) return null
  const record = value as { rating?: unknown; scale?: unknown }
  const rating = record.rating
  const scale = record.scale
  if (typeof rating !== 'number' || typeof scale !== 'number') return null
  if (!Number.isInteger(rating) || !Number.isInteger(scale)) return null
  if (scale < RATING_SCALES.min || scale > RATING_SCALES.max) return null
  if (rating < 1 || rating > scale) return null
  return { rating, scale }
}

/**
 * The point an answer carries, whatever scale it was given on. Used where the
 * scale is already stated by the field (exports, the database mirror, the
 * calculated field of CLC-001).
 */
export function ratingPosition(value: unknown): number | null {
  return readRatingAnswer(value)?.rating ?? null
}

export interface RatingBucket {
  /** The point this bucket counts. */
  position: number
  count: number
  /** Share of answers at this point, 0 to 1; 0 when nothing was answered. */
  share: number
}

export interface RatingSummary {
  /** Answers counted. */
  count: number
  /** Mean point, or null when nothing was answered (never 0, which would read
   * as "everybody rated the worst point"). */
  average: number | null
  /** One bucket per point of the stated scale, low to high. */
  distribution: RatingBucket[]
}

/**
 * Summarise answers to one field (rule 5). Answers given on another scale are
 * counted separately by the caller (they are a different question after a
 * scale edit); this function counts only the answers that match `spec.scale`.
 */
export function ratingSummary(spec: RatingSpec, values: unknown[]): RatingSummary {
  const buckets: RatingBucket[] = ratingPoints(spec).map((position) => ({
    position,
    count: 0,
    share: 0,
  }))
  let count = 0
  let total = 0
  for (const value of values) {
    const answer = readRatingAnswer(value)
    if (!answer || answer.scale !== spec.scale) continue
    const bucket = buckets[answer.rating - 1]
    if (!bucket) continue
    bucket.count += 1
    count += 1
    total += answer.rating
  }
  if (count > 0) for (const bucket of buckets) bucket.share = bucket.count / count
  return { count, average: count > 0 ? total / count : null, distribution: buckets }
}

/**
 * The export header for a rating field (rule 7): the label carries the scale,
 * so a column of numbers is readable without the form open. Never a star
 * glyph, because a spreadsheet cell of stars cannot be summed.
 */
export function ratingExportHeader(label: string, spec: RatingSpec): string {
  return `${label} (out of ${spec.scale})`
}

/** The export cell for a rating answer: the number, or blank when unanswered. */
export function ratingExportCell(value: unknown): number | '' {
  return readRatingAnswer(value)?.rating ?? ''
}
