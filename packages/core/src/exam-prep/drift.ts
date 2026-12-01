/**
 * PLN-125 — plan drift and regeneration.
 *
 * A plan made yesterday is out of date as soon as cards are added or a day is missed. This module
 * compares the inputs a plan was made from with the inputs now and says, in plain numbers, what
 * moved (rule 4). It decides nothing on its own: a stale plan keeps working and nothing is
 * regenerated without the learner accepting the offer (rule 3).
 *
 * Rules implemented here:
 *  - 1. Drift is measured on the inputs that matter: seen card count, mean exam-day recall, days
 *       left and the per-day limit.
 *  - 2. A drift above the threshold (5 percent change in mean recall, or any day lost) is stale.
 *  - 7. A plan whose exam is gone is orphaned and is never offered for regeneration.
 */

/** The inputs a plan was made from, and the same inputs now. */
export interface PlanInputs {
  /** Cards the plan considered (seen cards). */
  seenCards: number
  /** Mean exam-day recall the plan projected, 0 to 1. */
  meanExamRecall: number
  /** Whole days left before the exam day. */
  daysLeft: number
  /** Reviews the plan allows per day. */
  perDay: number
}

/** A change in mean recall at or above this marks the plan stale (rule 2). */
export const DRIFT_RECALL_THRESHOLD = 0.05

/** Which input moved. */
export type DriftField = 'seenCards' | 'meanExamRecall' | 'daysLeft' | 'perDay'

export interface DriftChange {
  field: DriftField
  before: number
  after: number
}

export interface PlanDrift {
  /** The plan is out of date enough to offer a re-plan. */
  stale: boolean
  /** Every input that moved, in the order the banner states them. */
  changes: DriftChange[]
  /** Fields that alone are enough to mark the plan stale (rule 2). */
  staleBecause: DriftField[]
}

/**
 * Compare the inputs a plan was made from with the inputs now.
 *
 * Recall is compared as an absolute change, so a fall and a rise of the same size both mark the
 * plan stale: either one means the estimate the learner is reading no longer holds. A lost day
 * always marks it stale, because the plan's day list is then wrong by one entry.
 */
export function detectDrift(before: PlanInputs, after: PlanInputs): PlanDrift {
  const changes: DriftChange[] = []
  const staleBecause: DriftField[] = []
  const fields: DriftField[] = ['daysLeft', 'meanExamRecall', 'seenCards', 'perDay']
  for (const field of fields) {
    if (before[field] === after[field]) continue
    changes.push({ field, before: before[field], after: after[field] })
  }
  if (after.daysLeft < before.daysLeft) staleBecause.push('daysLeft')
  // Recall is a float, so 0.8 - 0.75 lands just under the threshold; the epsilon keeps a
  // five-point change a five-point change.
  const recallMoved = Math.abs(after.meanExamRecall - before.meanExamRecall)
  if (recallMoved >= DRIFT_RECALL_THRESHOLD - 1e-9) {
    staleBecause.push('meanExamRecall')
  }
  return { stale: staleBecause.length > 0, changes, staleBecause }
}

/** The offer a stale plan shows, in the numbers the learner can check (rule 4). */
export interface DriftOffer {
  /** Cards the plan considered before, and now. */
  seenCards: { before: number; after: number }
  /** Mean exam-day recall before, and now. */
  meanExamRecall: { before: number; after: number }
  /** Days left before, and now. */
  daysLeft: { before: number; after: number }
  /** True when the plan may be offered for regeneration at all (rule 7). */
  offerRegenerate: boolean
}

export function driftOffer(
  before: PlanInputs,
  after: PlanInputs,
  opts: { orphaned?: boolean } = {},
): DriftOffer {
  return {
    seenCards: { before: before.seenCards, after: after.seenCards },
    meanExamRecall: { before: before.meanExamRecall, after: after.meanExamRecall },
    daysLeft: { before: before.daysLeft, after: after.daysLeft },
    offerRegenerate: !opts.orphaned,
  }
}

/** How many versions of a plan are kept; older ones are dropped with a note (rule 6). */
export const PLAN_VERSIONS_KEPT = 3
