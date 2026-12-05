/**
 * Ratings that resist manipulation (spec 07.03 MKT-203).
 *
 * One rating per device key per item, only from keys that installed the item, changeable at any time.
 * The score is a Bayesian average with a prior of 3.5 and a weight of 10, so two five-star ratings
 * cannot outrank a well-rated item with two hundred. A burst from brand-new keys is flagged for
 * review rather than silently dropped.
 */
export const PRIOR_MEAN = 3.5
export const PRIOR_WEIGHT = 10
export const RATING_TTL_MS = 2 * 365 * 24 * 60 * 60 * 1000
export const NEW_KEY_MS = 24 * 60 * 60 * 1000
export const BURST_WINDOW_MS = 24 * 60 * 60 * 1000
export const BURST_MIN_NEW_KEYS = 3

export interface Rating {
  itemId: string
  /** The device key that rated; one row per key per item. */
  keyId: string
  value: number
  createdAt: number
  updatedAt: number
  /** When the key itself was created, used to spot a burst (rule 6). */
  keyCreatedAt: number
}

export type RatingRefusal = 'not_installed' | 'own_item' | 'own_remix' | 'bad_value'

export interface RateContext {
  itemId: string
  raterKey: string
  /** The item's author key. */
  authorKey: string
  /** The author key of the item this one was remixed from, when it is a remix. */
  originAuthorKey?: string
  installed: boolean
  value: number
}

/** Rules 1 to 3: install first, one to five, never your own item and never a remix of it. */
export function ratingProblem(context: RateContext): RatingRefusal | null {
  if (!Number.isInteger(context.value) || context.value < 1 || context.value > 5) {
    return 'bad_value'
  }
  if (!context.installed) return 'not_installed'
  if (context.raterKey === context.authorKey) return 'own_item'
  if (context.originAuthorKey && context.raterKey === context.originAuthorKey) return 'own_remix'
  return null
}

/** Rule 2: a second rating replaces the first and keeps both timestamps. */
export function applyRating(
  existing: readonly Rating[],
  next: Omit<Rating, 'createdAt' | 'updatedAt'>,
  now: number,
): Rating[] {
  const previous = existing.find(
    (rating) => rating.itemId === next.itemId && rating.keyId === next.keyId,
  )
  if (!previous) {
    return [...existing, { ...next, createdAt: now, updatedAt: now }]
  }
  return existing.map((rating) =>
    rating === previous ? { ...rating, value: next.value, updatedAt: now } : rating,
  )
}

/** Rule 5: ratings older than two years leave the score but stay in the history. */
export function countedRatings(
  ratings: readonly Rating[],
  now: number,
  ttlMs = RATING_TTL_MS,
): Rating[] {
  return ratings.filter((rating) => now - rating.updatedAt <= ttlMs)
}

/** Rule 4: the displayed score, a Bayesian average that a burst cannot lift far. */
export function bayesScore(
  ratings: readonly Rating[],
  now: number,
  prior = PRIOR_MEAN,
  weight = PRIOR_WEIGHT,
): number {
  const counted = countedRatings(ratings, now)
  const sum = counted.reduce((total, rating) => total + rating.value, 0)
  return (prior * weight + sum) / (weight + counted.length)
}

/** Rule 7: the page shows the count and the shape, not only the average. */
export function distribution(ratings: readonly Rating[]): Record<1 | 2 | 3 | 4 | 5, number> {
  const counts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  for (const rating of ratings) {
    if (rating.value >= 1 && rating.value <= 5) counts[rating.value as 1 | 2 | 3 | 4 | 5] += 1
  }
  return counts
}

export interface BurstReport {
  flagged: boolean
  /** How many of the recent ratings came from keys younger than a day. */
  newKeys: number
  /** Those ratings are kept; this only asks a reviewer to look (rule 6). */
  recent: Rating[]
}

/** Rule 6: a burst from freshly created keys is recorded and flagged, never dropped. */
export function burstReport(
  ratings: readonly Rating[],
  now: number,
  minNewKeys = BURST_MIN_NEW_KEYS,
): BurstReport {
  const recent = ratings.filter((rating) => now - rating.createdAt <= BURST_WINDOW_MS)
  const newKeys = recent.filter((rating) => now - rating.keyCreatedAt <= NEW_KEY_MS).length
  return { flagged: newKeys >= minNewKeys, newKeys, recent }
}
