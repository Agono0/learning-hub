/**
 * Accommodation persistence (spec LMS-169 to LMS-175). The rules live in
 * `@learning-hub/core/courses`; this file reads and writes `accommodations`,
 * `accommodation_reviews` and `attempt_runs`.
 *
 * A grant is never deleted: withdrawing sets a time. A run keeps the limit it started with, so a
 * resume reads the run and never the accommodation, and an interrupted attempt is recorded on its
 * own and never becomes a zero.
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import {
  captureRun,
  durationStatistic,
  freshRunAfterInterrupt,
  interruptRun,
  isLiveAccommodation,
  learnerAccommodationLine,
  resumeRun,
  validateAccommodation,
  type Accommodation,
  type AccommodationError,
  type AccommodationFactor,
  type AttemptRun,
  type ExtensionReason,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import { accommodationReviews, accommodations, attemptRuns } from '../schema'

export interface AccommodationFailure {
  code:
    | AccommodationError['code']
    | 'not_found'
    | 'already_withdrawn'
    | 'not_interrupted'
    | 'window_closed'
  detail?: string
}

function toAccommodation(row: typeof accommodations.$inferSelect): Accommodation {
  const factor: AccommodationFactor =
    row.kind === 'percent'
      ? { kind: 'percent', percent: row.factorValue }
      : { kind: 'minutes', minutes: row.factorValue }
  return {
    id: String(row.id),
    courseId: row.courseId,
    userId: row.userId,
    factor,
    reason: row.reasonCode as ExtensionReason,
    note: row.note,
    grantedBy: row.grantedBy,
    grantedAt: row.grantedAt,
    withdrawnAt: row.withdrawnAt,
    hiddenByLearner: row.hiddenByLearner,
  }
}

function toRun(row: typeof attemptRuns.$inferSelect): AttemptRun {
  return {
    id: String(row.id),
    attemptId: row.attemptId,
    startedAt: row.startedAt,
    limitSeconds: row.limitSeconds,
    state: row.state,
    interruptedAt: row.interruptedAt,
    accommodated: row.accommodated,
  }
}

export function accommodationsOf(courseId: number, db: LearningHubDB = getDb()): Accommodation[] {
  return db
    .select()
    .from(accommodations)
    .where(eq(accommodations.courseId, courseId))
    .orderBy(asc(accommodations.id))
    .all()
    .map(toAccommodation)
}

/**
 * One grant by id, or null. The route reads it before a learner hides a line, so the row it hides
 * is the caller's own: the learner-facing action names an accommodation id and nothing else.
 */
export function accommodationById(
  id: number,
  db: LearningHubDB = getDb(),
): Accommodation | null {
  const row = db.select().from(accommodations).where(eq(accommodations.id, id)).all()[0]
  return row ? toAccommodation(row) : null
}

export function liveAccommodationFor(
  courseId: number,
  userId: string,
  db: LearningHubDB = getDb(),
): Accommodation | null {
  return (
    accommodationsOf(courseId, db).find(
      (row) => row.userId === userId && isLiveAccommodation(row),
    ) ?? null
  )
}

/** The one line the learner sees, or null when there is none, it was withdrawn or they hid it. */
export function learnerLineFor(
  courseId: number,
  userId: string,
  options: { locale?: string; dateText?: string } = {},
  db: LearningHubDB = getDb(),
): string | null {
  const row = liveAccommodationFor(courseId, userId, db)
  return learnerAccommodationLine(row, {
    locale: options.locale,
    dateText: options.dateText,
    grantedByRole: row?.grantedBy === 'owner' ? 'owner' : 'teacher',
  })
}

export function grantAccommodation(
  input: {
    courseId: number
    userId: string
    factor: AccommodationFactor
    reason: string
    note?: string
    grantedBy: string
    now?: number
  },
  db: LearningHubDB = getDb(),
): { ok: true; accommodations: Accommodation[] } | ({ ok: false } & AccommodationFailure) {
  const now = input.now ?? Date.now()
  const error = validateAccommodation({
    factor: input.factor,
    reason: input.reason,
    note: input.note,
  })
  if (error) return { ok: false, ...error }
  const existing = db
    .select()
    .from(accommodations)
    .where(
      and(
        eq(accommodations.courseId, input.courseId),
        eq(accommodations.userId, input.userId),
        isNull(accommodations.withdrawnAt),
      ),
    )
    .all()[0]
  const values = {
    courseId: input.courseId,
    userId: input.userId,
    kind: input.factor.kind,
    factorValue: input.factor.kind === 'percent' ? input.factor.percent : input.factor.minutes,
    reasonCode: input.reason,
    note: input.note ?? '',
    grantedBy: input.grantedBy,
    grantedAt: now,
  }
  if (existing) {
    db.update(accommodations).set(values).where(eq(accommodations.id, existing.id)).run()
  } else {
    db.insert(accommodations).values(values).run()
  }
  return { ok: true, accommodations: accommodationsOf(input.courseId, db) }
}

export function withdrawAccommodation(
  id: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; accommodations: Accommodation[] } | ({ ok: false } & AccommodationFailure) {
  const row = db.select().from(accommodations).where(eq(accommodations.id, id)).all()[0]
  if (!row) return { ok: false, code: 'not_found' }
  if (row.withdrawnAt !== null) return { ok: false, code: 'already_withdrawn' }
  db.update(accommodations).set({ withdrawnAt: now }).where(eq(accommodations.id, id)).run()
  return { ok: true, accommodations: accommodationsOf(row.courseId, db) }
}

/** Hiding the learner's own line changes nothing about the accommodation itself. */
export function setLearnerHidden(
  id: number,
  hidden: boolean,
  db: LearningHubDB = getDb(),
): Accommodation[] | null {
  const row = db.select().from(accommodations).where(eq(accommodations.id, id)).all()[0]
  if (!row) return null
  db.update(accommodations).set({ hiddenByLearner: hidden }).where(eq(accommodations.id, id)).run()
  return accommodationsOf(row.courseId, db)
}

export interface ReviewItem {
  reviewId: number | null
  itemKind: 'extension' | 'accommodation' | 'request'
  itemId: number
  userId: string
  label: string
  decision: 'keep' | 'end' | null
  decidedAt: number | null
  reviewerId: string | null
}

/**
 * The term review list. A live grant with no decision is listed as unreviewed rather than expiring
 * quietly, and every row is created once per term so a second visit does not duplicate it.
 */
export function reviewList(
  courseId: number,
  termStart: number,
  termEnd: number,
  db: LearningHubDB = getDb(),
): ReviewItem[] {
  const live = accommodationsOf(courseId, db).filter(isLiveAccommodation)
  const out: ReviewItem[] = []
  for (const row of live) {
    let existing = db
      .select()
      .from(accommodationReviews)
      .where(
        and(
          eq(accommodationReviews.termStart, termStart),
          eq(accommodationReviews.itemKind, 'accommodation'),
          eq(accommodationReviews.itemId, Number(row.id)),
        ),
      )
      .all()[0]
    if (!existing) {
      const inserted = db
        .insert(accommodationReviews)
        .values({ termStart, termEnd, itemKind: 'accommodation', itemId: Number(row.id) })
        .returning({ id: accommodationReviews.id })
        .all()[0]!
      existing = db
        .select()
        .from(accommodationReviews)
        .where(eq(accommodationReviews.id, inserted.id))
        .all()[0]!
    }
    out.push({
      reviewId: existing.id,
      itemKind: 'accommodation',
      itemId: Number(row.id),
      userId: row.userId,
      label:
        row.factor.kind === 'percent'
          ? `${row.factor.percent} per cent more time`
          : `${row.factor.minutes} more minutes`,
      decision: existing.decision,
      decidedAt: existing.decidedAt,
      reviewerId: existing.reviewerId,
    })
  }
  const requests = db
    .select()
    .from(accommodationReviews)
    .where(eq(accommodationReviews.itemKind, 'request'))
    .all()
  for (const request of requests) {
    const target = live.find((row) => Number(row.id) === request.itemId)
    if (!target) continue
    out.push({
      reviewId: request.id,
      itemKind: 'request',
      itemId: request.itemId,
      userId: target.userId,
      label: '',
      decision: request.decision,
      decidedAt: request.decidedAt,
      reviewerId: request.reviewerId,
    })
  }
  return out
}

/**
 * A learner asks for a review. It reaches a person as an unreviewed request in the owner's list, and
 * it carries no detail beyond the request itself: no note, no reason, nothing medical.
 */
export function requestReview(
  courseId: number,
  userId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): ReviewItem | null {
  const live = liveAccommodationFor(courseId, userId, db)
  if (!live) return null
  const inserted = db
    .insert(accommodationReviews)
    .values({
      termStart: now,
      termEnd: now,
      itemKind: 'request',
      itemId: Number(live.id),
    })
    .returning({ id: accommodationReviews.id })
    .all()[0]!
  return {
    reviewId: inserted.id,
    itemKind: 'request',
    itemId: Number(live.id),
    userId,
    label: '',
    decision: null,
    decidedAt: null,
    reviewerId: null,
  }
}

export function decideReview(
  reviewId: number,
  decision: 'keep' | 'end',
  reviewerId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): ReviewItem | null {
  const row = db
    .select()
    .from(accommodationReviews)
    .where(eq(accommodationReviews.id, reviewId))
    .all()[0]
  if (!row) return null
  db.update(accommodationReviews)
    .set({ decision, reviewerId, decidedAt: now })
    .where(eq(accommodationReviews.id, reviewId))
    .run()
  if (decision === 'end') {
    db.update(accommodations)
      .set({ withdrawnAt: now })
      .where(eq(accommodations.id, row.itemId))
      .run()
  }
  const target = db.select().from(accommodations).where(eq(accommodations.id, row.itemId)).all()[0]
  return {
    reviewId,
    itemKind: 'accommodation',
    itemId: row.itemId,
    userId: target?.userId ?? '',
    label: '',
    decision,
    decidedAt: now,
    reviewerId,
  }
}

/** A run starts with its limit already decided from the live accommodation, if there is one. */
export function startRun(
  input: {
    attemptId: string
    userId: string
    courseId: number
    baseSeconds: number
    now?: number
  },
  db: LearningHubDB = getDb(),
): AttemptRun {
  const now = input.now ?? Date.now()
  const factor = liveAccommodationFor(input.courseId, input.userId, db)?.factor ?? null
  const run = captureRun({
    id: 'new',
    attemptId: input.attemptId,
    baseSeconds: input.baseSeconds,
    factor,
    now,
  })
  const inserted = db
    .insert(attemptRuns)
    .values({
      attemptId: run.attemptId,
      userId: input.userId,
      startedAt: run.startedAt,
      limitSeconds: run.limitSeconds,
      state: run.state,
      accommodated: run.accommodated,
    })
    .returning({ id: attemptRuns.id })
    .all()[0]!
  return { ...run, id: String(inserted.id) }
}

export function runsOf(attemptId: string, db: LearningHubDB = getDb()): AttemptRun[] {
  return db
    .select()
    .from(attemptRuns)
    .where(eq(attemptRuns.attemptId, attemptId))
    .orderBy(asc(attemptRuns.id))
    .all()
    .map(toRun)
}

export function interruptRunById(
  runId: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): AttemptRun | null {
  const row = db.select().from(attemptRuns).where(eq(attemptRuns.id, runId)).all()[0]
  if (!row) return null
  const next = interruptRun(toRun(row), now)
  db.update(attemptRuns)
    .set({ state: next.state, interruptedAt: next.interruptedAt })
    .where(eq(attemptRuns.id, runId))
    .run()
  return next
}

export function resumeRunById(
  runId: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
):
  { ok: true; run: AttemptRun; remainingSeconds: number } | ({ ok: false } & AccommodationFailure) {
  const row = db.select().from(attemptRuns).where(eq(attemptRuns.id, runId)).all()[0]
  if (!row) return { ok: false, code: 'not_found' }
  const result = resumeRun(toRun(row), now)
  if (!result.ok) return { ok: false, code: result.code }
  db.update(attemptRuns).set({ state: 'running' }).where(eq(attemptRuns.id, runId)).run()
  return { ok: true, run: result.run, remainingSeconds: result.remainingSeconds }
}

/** A run past its window keeps its record, and a fresh run is offered under the same limit. */
export function freshRunFor(
  runId: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): AttemptRun | null {
  const row = db.select().from(attemptRuns).where(eq(attemptRuns.id, runId)).all()[0]
  if (!row) return null
  const fresh = freshRunAfterInterrupt(toRun(row), { id: 'new', now })
  const inserted = db
    .insert(attemptRuns)
    .values({
      attemptId: fresh.attemptId,
      userId: row.userId,
      startedAt: fresh.startedAt,
      limitSeconds: fresh.limitSeconds,
      state: fresh.state,
      accommodated: fresh.accommodated,
    })
    .returning({ id: attemptRuns.id })
    .all()[0]!
  return { ...fresh, id: String(inserted.id) }
}

/** The class duration average leaves accommodated runs out and says how many it left out. */
export function durationStatsFor(
  courseId: number,
  db: LearningHubDB = getDb(),
): {
  averageSeconds: number | null
  counted: number
  excluded: number
  note: string | null
} {
  const rows = db.select().from(attemptRuns).where(eq(attemptRuns.state, 'submitted')).all()
  return durationStatistic(
    rows.map((row) => ({
      durationSeconds: Math.max(
        0,
        Math.round(((row.endedAt ?? row.startedAt) - row.startedAt) / 1000),
      ),
      accommodated: row.accommodated,
    })),
  )
}
