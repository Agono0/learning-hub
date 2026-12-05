/**
 * PLN-325 — the plan a learner returns to a week later.
 *
 * A saved plan is shown with the date it was computed and the assumptions it used. It is marked
 * stale when the learner's review history has moved enough that the estimate would change, and the
 * mark states the date of the last computation (rule 2). Nothing here regenerates anything: a stale
 * plan keeps working and the app offers a recompute as one action (rule 3). A plan whose exam has
 * passed is marked past rather than deleted, and a plan whose exam row is gone is orphaned and is
 * never offered for recompute (rules 6 and 7 of PLN-125, which reads the same inputs).
 *
 * Pure: the caller passes what changed since `computedAt`, so the same marks come out on every
 * device and in a test with fixed day keys.
 */

/** Why a saved plan is marked stale, in the order the screen states it. */
export type SavedPlanReason = 'reviews' | 'cards'

/** A share of the plan's reviews after which the review history has moved enough to matter. */
export const STALE_REVIEW_FRACTION = 0.05

/** What the caller knows about the time since the plan was computed. */
export interface SavedPlanInputs {
  /** ISO timestamp the plan was computed at. */
  computedAt: string
  /** ISO timestamp its blocks were accepted at, when they were. */
  acceptedAt?: string | null
  /** Reviews made after `computedAt`. */
  reviewsSince: number
  /** Cards added after `computedAt`, which the plan never saw. */
  cardsAddedSince: number
  /** The exam's day key (YYYY-MM-DD), or null when the exam row is gone. */
  examDay: string | null
  /** The learner's today, as a day key. */
  today: string
}

/** The marks a saved plan carries when it is read. */
export interface SavedPlanMarks {
  computedAt: string
  acceptedAt: string | null
  /** The review history moved enough that the estimate would change. */
  stale: boolean
  reasons: SavedPlanReason[]
  /** The exam day has passed: the plan is kept for reading, not offered. */
  past: boolean
  /** The exam row is gone: the plan is kept, never offered. */
  orphaned: boolean
  /** True when the screen may offer the one-action recompute (rule 3). */
  offerRecompute: boolean
  /** Reviews made since the plan was computed, stated with the mark. */
  reviewsSince: number
}

/** Reviews after which a plan of this size is considered moved: at least one, else 5 percent. */
export function reviewsThatMarkStale(plannedReviews: number): number {
  if (plannedReviews <= 0) return 1
  return Math.max(1, Math.ceil(plannedReviews * STALE_REVIEW_FRACTION))
}

/**
 * The marks a saved plan carries, from what changed since it was computed.
 *
 * `plannedReviews` is the figure the saved plan itself stated, so a small plan needs fewer reviews
 * to be marked than a large one: five percent of what it asked for, and never fewer than one.
 */
export function savedPlanMarks(
  inputs: SavedPlanInputs,
  figures: { plannedReviews: number },
): SavedPlanMarks {
  const reasons: SavedPlanReason[] = []
  if (inputs.reviewsSince >= reviewsThatMarkStale(figures.plannedReviews)) reasons.push('reviews')
  if (inputs.cardsAddedSince > 0) reasons.push('cards')
  const orphaned = inputs.examDay === null
  const past = inputs.examDay !== null && inputs.examDay < inputs.today
  return {
    computedAt: inputs.computedAt,
    acceptedAt: inputs.acceptedAt ?? null,
    stale: reasons.length > 0,
    reasons,
    past,
    orphaned,
    offerRecompute: !orphaned && !past,
    reviewsSince: inputs.reviewsSince,
  }
}
