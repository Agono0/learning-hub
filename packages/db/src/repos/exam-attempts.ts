/**
 * Course exam attempts (spec LMS-224 to LMS-226): the retake rules, the attempts list with its best
 * and latest labels, the decision whether a retake is allowed now, and the per-question review.
 * Attempts are only ever read here; `recordExamAttempt` in the learning repo appends them.
 */
import { and, asc, eq, isNull, or } from 'drizzle-orm'
import {
  REVIEW_DAYS,
  bestAndLatest,
  canRetake,
  reviewAttempt,
  type RetakeDecision,
  type RetakePolicy,
  type ReviewLine,
  type StoredAttempt,
} from '@learning-hub/core/courses'
import type { LhcfCourse } from '@learning-hub/core/curriculum'
import { getDb, type LearningHubDB } from '../client'
import { effectivePassMark } from './pass-marks'
import { courseExamAttempts, courseExamSettings, courses } from '../schema'

const MIN = 60_000
const DAY = 86_400_000

export type ExamSettingsFailure =
  { code: 'unknown_course' } | { code: 'bad_setting'; field: 'cooldownMinutes' | 'maxAttempts' }

export function getRetakePolicy(courseId: number, db: LearningHubDB = getDb()): RetakePolicy {
  const row = db
    .select()
    .from(courseExamSettings)
    .where(eq(courseExamSettings.courseId, courseId))
    .all()[0]
  return {
    cooldownMs: row?.cooldownMinutes != null ? row.cooldownMinutes * MIN : null,
    maxAttempts: row?.maxAttempts ?? null,
  }
}

/** Both settings are optional. A cooldown is up to 30 days; a limit is 1 to 100. */
export function setRetakeRules(
  courseId: number,
  input: { cooldownMinutes: number | null; maxAttempts: number | null },
  actorId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true } | { ok: false; error: ExamSettingsFailure } {
  if (!db.select({ id: courses.id }).from(courses).where(eq(courses.id, courseId)).all()[0]) {
    return { ok: false, error: { code: 'unknown_course' } }
  }
  const { cooldownMinutes, maxAttempts } = input
  if (
    cooldownMinutes !== null &&
    (!Number.isInteger(cooldownMinutes) || cooldownMinutes < 1 || cooldownMinutes > 43_200)
  ) {
    return { ok: false, error: { code: 'bad_setting', field: 'cooldownMinutes' } }
  }
  if (
    maxAttempts !== null &&
    (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 100)
  ) {
    return { ok: false, error: { code: 'bad_setting', field: 'maxAttempts' } }
  }
  const values = { cooldownMinutes, maxAttempts, updatedAt: now, updatedBy: actorId }
  db.insert(courseExamSettings)
    .values({ courseId, ...values })
    .onConflictDoUpdate({ target: courseExamSettings.courseId, set: values })
    .run()
  return { ok: true }
}

/**
 * The attempts of one course, kept to one learner when a learner is named. A row with no learner was
 * written before the column existed, under the one-learner-per-database assumption, so it stays
 * visible to every caller: it cannot be attributed, and hiding it would erase the history of the
 * learner it was recorded for. That means such a row can still move another learner's best, which is
 * the limit of the fix and ends when no rows without a learner are left. Every row written since
 * carries its learner and is never shown to another one.
 */
function storedAttempts(courseId: number, db: LearningHubDB, learner?: string | null) {
  const where = [eq(courseExamAttempts.courseId, courseId)]
  if (learner) {
    // `or` is typed `SQL | undefined`; with two conditions it is always defined, and the guard keeps
    // the array `SQL[]` for the compiler as well.
    const mine = or(eq(courseExamAttempts.learnerId, learner), isNull(courseExamAttempts.learnerId))
    if (mine) where.push(mine)
  }
  return db
    .select()
    .from(courseExamAttempts)
    .where(and(...where))
    .orderBy(asc(courseExamAttempts.takenAt), asc(courseExamAttempts.id))
    .all()
}

/**
 * The per-question results of a course's exam attempts, for the item analysis (LMS-052). Each row
 * carries the bank and version it was graded against, so a caller can leave out the attempts whose
 * item wording has moved since.
 */
export function courseAttemptResults(
  courseId: number,
  database?: LearningHubDB,
): { results: number[]; bankId: number | null; bankVersion: number | null }[] {
  const db = database ?? getDb()
  return db
    .select({
      results: courseExamAttempts.results,
      bankId: courseExamAttempts.bankId,
      bankVersion: courseExamAttempts.bankVersion,
    })
    .from(courseExamAttempts)
    .where(eq(courseExamAttempts.courseId, courseId))
    .all()
}

export interface AttemptSummary {
  id: number
  score: number
  /** Null when the course states no pass mark: the attempt shows a score only. */
  passed: boolean | null
  takenAt: string
  label: 'best' | 'latest' | 'best_and_latest' | null
  reviewAvailable: boolean
}

export interface ExamAttemptsView {
  hasExam: boolean
  passMark: number | null
  /**
   * The retake rules as numbers, which is what the panel needs: it states the limit itself from
   * `l9.exam.limit.none` / `l9.exam.limit.some`, so the reader gets it in their own language. There
   * is no ready-made sentence here on purpose — a server-side English string was shown to every
   * Arabic reader as English, and nothing read it anyway (LMS-224).
   */
  policy: { cooldownMinutes: number | null; maxAttempts: number | null }
  retake: RetakeDecision
  attempts: AttemptSummary[]
}

export function getExamAttempts(
  courseId: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
  /** Whose attempts these are. Omitted, the view is the whole course's, for staff reads. */
  learner?: string | null,
): ExamAttemptsView | null {
  const course = db.select().from(courses).where(eq(courses.id, courseId)).all()[0]
  if (!course) return null
  const exam = (course.spec as LhcfCourse | null)?.finalExam ?? null
  const rows = storedAttempts(courseId, db, learner)
  const stored: StoredAttempt[] = rows.map((r) => ({
    id: String(r.id),
    score: r.score,
    passed: r.passed,
    takenAt: r.takenAt,
  }))
  const { best, latest } = bestAndLatest(stored)
  const policy = getRetakePolicy(courseId, db)
  return {
    hasExam: exam !== null,
    // `?? null`, not a default: a course that states no pass mark reports none (LMS-225 rule 7).
    passMark: exam ? (effectivePassMark(courseId, exam.passScore ?? null, db) ?? null) : null,
    policy: {
      cooldownMinutes: policy.cooldownMs === null ? null : policy.cooldownMs / MIN,
      maxAttempts: policy.maxAttempts,
    },
    retake: canRetake(stored, policy, now),
    // Newest first, so the learner sees the latest attempt at the top.
    attempts: rows
      .map((r) => {
        const isBest = best?.id === String(r.id)
        const isLatest = latest?.id === String(r.id)
        return {
          id: r.id,
          score: r.score,
          passed: r.passed,
          takenAt: r.takenAt,
          label:
            isBest && isLatest ? 'best_and_latest' : isBest ? 'best' : isLatest ? 'latest' : null,
          reviewAvailable: now - Date.parse(r.takenAt) <= REVIEW_DAYS * DAY,
        } satisfies AttemptSummary
      })
      .reverse(),
  }
}

/**
 * One attempt reviewed question by question. A question that is no longer in the exam is shown as
 * removed rather than hidden. The table holds scores only, so the learner's answers are not shown.
 */
export function reviewExamAttempt(
  courseId: number,
  attemptId: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
  /**
   * Whose review this is. Named, another learner's attempt answers not_found rather than forbidden,
   * so the attempt id cannot be used to learn that someone else sat the exam.
   */
  learner?: string | null,
): { ok: true; lines: ReviewLine[] } | { ok: false; error: 'not_found' | 'review_expired' } {
  const row = storedAttempts(courseId, db, learner).find((r) => r.id === attemptId)
  if (!row) return { ok: false, error: 'not_found' }
  if (now - Date.parse(row.takenAt) > REVIEW_DAYS * DAY)
    return { ok: false, error: 'review_expired' }
  const course = db.select().from(courses).where(eq(courses.id, courseId)).all()[0]
  const current = (course?.spec as LhcfCourse | null)?.finalExam?.exercises.length ?? 0
  const ids = row.results.map((_, i) => (i < current ? `q${i + 1}` : null))
  const lines = reviewAttempt(
    row.results,
    ids,
    () => null,
    (q) => ids.includes(q),
  )
  return { ok: true, lines }
}
