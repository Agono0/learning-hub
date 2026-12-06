/**
 * Course exam attempts (spec LMS-224 to LMS-226): the retake rules, the attempts list with its best
 * and latest labels, the decision whether a retake is allowed now, and the per-question review.
 * Attempts are only ever read here; `recordExamAttempt` in the learning repo appends them.
 */
import { asc, eq } from 'drizzle-orm'
import {
  REVIEW_DAYS,
  attemptLimitNotice,
  bestAndLatest,
  canRetake,
  examEligible,
  placementUnitOf,
  reviewAttempt,
  type BankItem,
  type RetakeDecision,
  type RetakePolicy,
  type ReviewLine,
  type StoredAttempt,
} from '@learning-hub/core/courses'
import type { LhcfCourse } from '@learning-hub/core/curriculum'
import { getDb, type LearningHubDB } from '../client'
import { effectivePassMark } from './pass-marks'
import { examItemsAtVersion, examItemsForCourse } from './question-banks'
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

function storedAttempts(courseId: number, db: LearningHubDB) {
  return db
    .select()
    .from(courseExamAttempts)
    .where(eq(courseExamAttempts.courseId, courseId))
    .orderBy(asc(courseExamAttempts.takenAt), asc(courseExamAttempts.id))
    .all()
}

export interface AttemptSummary {
  id: number
  score: number
  passed: boolean
  takenAt: string
  label: 'best' | 'latest' | 'best_and_latest' | null
  reviewAvailable: boolean
}

export interface ExamAttemptsView {
  hasExam: boolean
  passMark: number | null
  policy: { cooldownMinutes: number | null; maxAttempts: number | null }
  limitNotice: string
  retake: RetakeDecision
  attempts: AttemptSummary[]
}

export function getExamAttempts(
  courseId: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): ExamAttemptsView | null {
  const course = db.select().from(courses).where(eq(courses.id, courseId)).all()[0]
  if (!course) return null
  const exam = (course.spec as LhcfCourse | null)?.finalExam ?? null
  const rows = storedAttempts(courseId, db)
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
    passMark: exam ? effectivePassMark(courseId, exam.passScore, db) : null,
    policy: {
      cooldownMinutes: policy.cooldownMs === null ? null : policy.cooldownMs / MIN,
      maxAttempts: policy.maxAttempts,
    },
    limitNotice: attemptLimitNotice(policy),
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
 * The question ids, unit lookup and bank membership a review line is built from.
 *
 * An attempt graded from a question bank stores the bank and the version it drew from, so the review
 * names the items by their own stable keys, in the order the exam drew them (placement items are not
 * graded, LMS-081 rule 7, so the graded order is the snapshot with those items filtered out). Those
 * keys are what a wrong-answer report names too, so the two screens can speak about the same item.
 * An attempt with no bank keeps the positional `q<n>` ids it has always had: there is no stable key
 * to name, and a position is honest about that.
 */
function reviewLookup(
  row: { bankId: number | null; bankVersion: number | null; results: number[] },
  courseId: number,
  db: LearningHubDB,
): { ids: (string | null)[]; unitOf: (key: string) => string | null; inBank: (key: string) => boolean } {
  const graded = (items: BankItem[] | null): BankItem[] => (items ? examEligible(items) : [])
  const snapshot =
    row.bankId !== null && row.bankVersion !== null
      ? graded(examItemsAtVersion(row.bankId, row.bankVersion, db))
      : []
  if (snapshot.length === 0) {
    const current = (db.select().from(courses).where(eq(courses.id, courseId)).all()[0]?.spec as
      | LhcfCourse
      | null)?.finalExam?.exercises.length ?? 0
    const ids = row.results.map((_, i) => (i < current ? `q${i + 1}` : null))
    return { ids, unitOf: () => null, inBank: (key) => ids.includes(key) }
  }
  // The unit link an item carries is its placement unit; a graded item is never a placement item,
  // so this answers null for every exam question today and starts answering the day one carries it.
  const unitOf = (key: string): string | null => {
    const item = snapshot.find((i) => i.key === key)
    return item ? placementUnitOf(item.exercise) : null
  }
  // "Removed" means the current exam no longer holds the item, so membership is read from the
  // course's pin now; an attempt whose course has no pin left is measured against its own snapshot.
  const current = graded(examItemsForCourse(courseId, db)?.items ?? null)
  const inBank = new Set((current.length > 0 ? current : snapshot).map((i) => i.key))
  return {
    ids: row.results.map((_, i) => snapshot[i]?.key ?? null),
    unitOf,
    inBank: (key) => inBank.has(key),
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
): { ok: true; lines: ReviewLine[] } | { ok: false; error: 'not_found' | 'review_expired' } {
  const row = storedAttempts(courseId, db).find((r) => r.id === attemptId)
  if (!row) return { ok: false, error: 'not_found' }
  if (now - Date.parse(row.takenAt) > REVIEW_DAYS * DAY)
    return { ok: false, error: 'review_expired' }
  const { ids, unitOf, inBank } = reviewLookup(row, courseId, db)
  const lines = reviewAttempt(row.results, ids, unitOf, inBank)
  return { ok: true, lines }
}
