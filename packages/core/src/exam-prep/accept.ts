/**
 * PLN-321 — the one action that turns a review plan into dated study blocks.
 *
 * The exam-prep planner (`model.ts`) is a pure estimate: it says how many reviews each day needs
 * and writes nothing. Accepting a plan is the only action that creates work, and it creates study
 * blocks, never review dates: the scheduler's due dates stay exactly as they were (rule 2).
 *
 * Rules implemented here (spec 19.24, PLN-321):
 *  - 3. Every block is labelled with the exam it serves, so a learner can see why it exists.
 *  - 4. A second accept is refused, with the date of the plan already accepted.
 *  - 7. The accept action states how many blocks it will create before it creates them.
 *  - A rest day produces no block at all (PLN-319 rule 7): no zero-minute rows.
 */

import type { PrepPlan } from './model'

/**
 * Seconds of work one planned review is assumed to take, used to size the block.
 *
 * This is a product constant, not a measurement: the plan counts reviews, and a block is minutes.
 * Twenty seconds is the figure the session screens already assume for a graded card.
 */
export const SECONDS_PER_REVIEW = 20

/** Blocks are rounded up to this many minutes, so a block is never shorter than a real sitting. */
const ROUND_TO_MINUTES = 5
/** A day with any reviews gets at least this much time, so a block is worth starting. */
const MIN_BLOCK_MINUTES = 10
/** Blocks longer than this are split into two, because a sitting that long is not one sitting. */
const MAX_BLOCK_MINUTES = 120

/** One block the accept action will create. */
export interface AcceptedBlock {
  date: string
  minutes: number
  /** The exam the block serves, named on the block (rule 3). */
  label: string
}

export interface ExamAcceptPreview {
  /** Blocks that would be created, in date order. */
  blocks: AcceptedBlock[]
  /** Total minutes across the plan. */
  totalMinutes: number
  /** Reviews the plan asks for, across every day. */
  plannedReviews: number
  /** Days that carry at least one review. */
  studyDays: number
  /** Days the plan marks as rest: they produce no block (PLN-319 rule 7). */
  restDays: number
}

export type AcceptRefusal = {
  ok: false
  reason: 'expired' | 'already-accepted' | 'empty'
  detail: string
}

export type ExamAcceptDecision = { ok: true; preview: ExamAcceptPreview } | AcceptRefusal

/** Minutes a day of `reviews` reviews becomes: rounded up, never below the minimum, split when long. */
export function minutesForReviews(reviews: number): number {
  if (reviews <= 0) return 0
  const raw = (reviews * SECONDS_PER_REVIEW) / 60
  const rounded = Math.ceil(raw / ROUND_TO_MINUTES) * ROUND_TO_MINUTES
  return Math.max(MIN_BLOCK_MINUTES, rounded)
}

/**
 * Decide whether a plan can be accepted, and what it would create.
 *
 * `alreadyAcceptedAt` is the stored acceptance of this exam's plan, if any: a second accept is
 * refused with that date rather than creating the blocks twice (rule 4).
 */
export function previewAccept(
  plan: PrepPlan,
  opts: { examTitle: string; alreadyAcceptedAt?: string | null; examId?: number | null } = {
    examTitle: 'exam',
  },
): ExamAcceptDecision {
  if (plan.expired) {
    return {
      ok: false,
      reason: 'expired',
      detail: `The exam date ${plan.exam} has passed, so there is nothing left to plan.`,
    }
  }
  if (opts.alreadyAcceptedAt) {
    return {
      ok: false,
      reason: 'already-accepted',
      detail: `This plan was already accepted on ${opts.alreadyAcceptedAt}; accepting again would double the blocks.`,
    }
  }

  const blocks: AcceptedBlock[] = []
  let totalMinutes = 0
  let plannedReviews = 0
  let restDays = 0
  for (const day of plan.days) {
    if (day.rest) {
      restDays += 1
      continue
    }
    const reviews = day.reviews.length
    if (!reviews) continue
    plannedReviews += reviews
    const minutes = minutesForReviews(reviews)
    totalMinutes += minutes
    // A block that long is two sittings, so it is created as two blocks of half the time.
    if (minutes > MAX_BLOCK_MINUTES) {
      const half = Math.ceil(minutes / 2)
      blocks.push({ date: day.date, minutes: half, label: `${opts.examTitle} — reviews` })
      blocks.push({ date: day.date, minutes: minutes - half, label: `${opts.examTitle} — reviews` })
    } else {
      blocks.push({ date: day.date, minutes, label: `${opts.examTitle} — reviews` })
    }
  }

  if (!blocks.length) {
    return {
      ok: false,
      reason: 'empty',
      detail: 'This plan has no reviews to schedule, so accepting it would create nothing.',
    }
  }

  return {
    ok: true,
    preview: {
      blocks,
      totalMinutes,
      plannedReviews,
      studyDays: plan.days.filter((d) => !d.rest && d.reviews.length > 0).length,
      restDays,
    },
  }
}

// ─── Placing the accepted blocks into a day (PLN-321) ────────────────────────

/** A block already on the day, as minutes from local midnight. */
export interface OccupiedInterval {
  startMinute: number
  endMinute: number
}

/** An accepted block with the time of day it was placed at. */
export interface PlacedAcceptedBlock extends AcceptedBlock {
  startMinute: number
  endMinute: number
}

/** Accepted blocks start no earlier than this many minutes past local midnight (9:00). */
export const DEFAULT_DAY_START_MINUTE = 9 * 60
/** Nothing is placed at or after local midnight; a block that does not fit is reported unplaced. */
export const DAY_END_MINUTE = 24 * 60

export interface PlacementOfAccepted {
  placed: PlacedAcceptedBlock[]
  /** Days whose block did not fit before midnight, with the minutes that were not placed. */
  unplaced: { date: string; minutes: number }[]
}

function overlaps(a: OccupiedInterval, startMinute: number, endMinute: number): boolean {
  return startMinute < a.endMinute && a.startMinute < endMinute
}

/** The earliest start at or after `dayStart` whose block misses every interval already on the day. */
function firstFit(
  busy: readonly OccupiedInterval[],
  minutes: number,
  dayStart: number,
): { startMinute: number; endMinute: number } | null {
  let start = dayStart
  for (;;) {
    const end = start + minutes
    if (end > DAY_END_MINUTE) return null
    const clash = busy.find((a) => overlaps(a, start, end))
    if (!clash) return { startMinute: start, endMinute: end }
    start = clash.endMinute
  }
}

/**
 * Give each accepted block a time of day, around whatever is already planned (PLN-321 rule 4).
 *
 * The plan says how long a day's reviews take, not when the learner is free, so a block goes into
 * the first gap of that day that holds it, from the day's study start. A block that cannot fit
 * before midnight is returned in `unplaced` rather than shortened or dropped silently: the accept
 * states the same figures before it creates anything (rule 7).
 */
export function placeAcceptedBlocks(
  blocks: readonly AcceptedBlock[],
  occupied: Readonly<Record<string, readonly OccupiedInterval[]>> = {},
  opts: { dayStartMinute?: number } = {},
): PlacementOfAccepted {
  const dayStart = opts.dayStartMinute ?? DEFAULT_DAY_START_MINUTE
  const busyByDate = new Map<string, OccupiedInterval[]>()
  const placed: PlacedAcceptedBlock[] = []
  const unplaced: { date: string; minutes: number }[] = []
  for (const block of blocks) {
    const minutes = Math.max(1, Math.round(block.minutes))
    const busy = busyByDate.get(block.date) ?? [...(occupied[block.date] ?? [])]
    busy.sort((a, b) => a.startMinute - b.startMinute)
    busyByDate.set(block.date, busy)
    const slot = firstFit(busy, minutes, dayStart)
    if (!slot) {
      unplaced.push({ date: block.date, minutes })
      continue
    }
    busy.push(slot)
    placed.push({ ...block, ...slot })
  }
  return { placed, unplaced }
}
