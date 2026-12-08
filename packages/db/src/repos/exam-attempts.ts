/**
 * Course exam attempts (spec LMS-224 to LMS-226): the retake rules, the attempts list with its best
 * and latest labels, the decision whether a retake is allowed now, and the per-question review.
 * Attempts are only ever read here; `recordExamAttempt` in the learning repo appends them.
 */
import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm'
import {
  REVIEW_DAYS,
  examEligible,
  placementUnitOf,
  type BankItem,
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
import { getOwnerActorId } from './owner-auth'
import { effectivePassMark } from './pass-marks'
import { appendAuditEvent } from './workspace-audit-trail'
import { withTransaction } from '../transaction'
import { examItemsAtVersion, examItemsForCourse } from './question-banks'
import { certificates, courseExamAttempts, courseExamSettings, courses } from '../schema'
import { courseWorkspaceId } from './curriculum'
import { inCurriculumWorkspace } from './curriculum-scope'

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
  const course = db
    .select({ title: courses.title })
    .from(courses)
    .where(eq(courses.id, courseId))
    .all()[0]
  if (!course) {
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
  const before =
    db
      .select()
      .from(courseExamSettings)
      .where(eq(courseExamSettings.courseId, courseId))
      .all()[0] ?? null
  withTransaction((tx) => {
    tx.insert(courseExamSettings)
      .values({ courseId, ...values })
      .onConflictDoUpdate({ target: courseExamSettings.courseId, set: values })
      .run()
    // A retake rule decides whether a learner may sit the exam again, so it is course policy and
    // belongs on the course chain beside the completion rule. Both sides are on the row: "how many
    // attempts" only means something against what it was.
    appendAuditEvent(tx as unknown as LearningHubDB, {
      scope: 'content',
      scopeKey: String(courseId),
      workspaceId: null,
      actor: actorId,
      action: 'course.retake_rules.changed',
      target: String(courseId),
      targetTitle: course.title,
      oldValue: {
        cooldownMinutes: before?.cooldownMinutes ?? null,
        maxAttempts: before?.maxAttempts ?? null,
      },
      newValue: { cooldownMinutes, maxAttempts },
    })
  }, db)
  return { ok: true }
}

/**
 * Whether a row written before the learner column existed belongs in this learner's view (#3837).
 *
 * Those rows were written under the one-learner-per-database assumption, and that one learner was the
 * database's own account. So they stay in the owner's view, where they are that person's history, and
 * they leave every other learner's view: they cannot be attributed, and a scoped read that returned
 * them put one learner's old attempt in another learner's list, let it move their best, and through
 * the review read handed them someone else's answers. The staff read names no learner, so it still
 * returns them, marked `preLearner`, because there they are the course's record, not a learner's.
 *
 * A database with no owner row cannot say who wrote them, so the assumption stands and they stay
 * visible; an install always has one.
 */
function unattributedInViewOf(learner: string | null | undefined, db: LearningHubDB): boolean {
  if (!learner) return true
  const owner = getOwnerActorId({ db })
  return owner === null || owner === learner
}

/**
 * The attempts of one course, kept to one learner when a learner is named. Every row written since the
 * learner column carries its learner and is never shown to another one. A row with no learner was
 * written before the column existed and is shown only where it cannot be someone else's: the owner's
 * own view and the staff read (see `unattributedInViewOf`).
 */
function storedAttempts(courseId: number, db: LearningHubDB, learner?: string | null) {
  const where = [
    eq(courseExamAttempts.courseId, courseId),
    isNull(courseExamAttempts.deletedAt),
    inCurriculumWorkspace(courseExamAttempts.workspaceId, courseWorkspaceId(courseId, db)),
  ]
  if (learner) {
    if (unattributedInViewOf(learner, db)) {
      // `or` is typed `SQL | undefined`; with two conditions it is always defined, and the guard keeps
      // the array `SQL[]` for the compiler as well.
      const mine = or(
        eq(courseExamAttempts.learnerId, learner),
        isNull(courseExamAttempts.learnerId),
      )
      if (mine) where.push(mine)
    } else {
      where.push(eq(courseExamAttempts.learnerId, learner))
    }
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
    .where(
      and(
        eq(courseExamAttempts.courseId, courseId),
        isNull(courseExamAttempts.deletedAt),
        inCurriculumWorkspace(courseExamAttempts.workspaceId, courseWorkspaceId(courseId, db)),
      ),
    )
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
  /** Written before attempts carried a learner: the owner's history, and never another learner's. */
  preLearner: boolean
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
  // The retake allowance counts only the attempts that belong to this learner. A row with no learner
  // was written before the column existed and belongs to nobody, so it cannot use up anyone's
  // retakes. The list below still shows those rows, because there they are the record of a learner.
  const owned = learner ? rows.filter((r) => r.learnerId === learner) : rows
  const counted: StoredAttempt[] = owned.map((r) => ({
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
    retake: canRetake(counted, policy, now),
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
          preLearner: r.learnerId === null,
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
  row: {
    workspaceId: number | null
    bankId: number | null
    bankVersion: number | null
    results: number[]
  },
  courseId: number,
  db: LearningHubDB,
): {
  ids: (string | null)[]
  unitOf: (key: string) => string | null
  inBank: (key: string) => boolean
} {
  const graded = (items: BankItem[] | null): BankItem[] => (items ? examEligible(items) : [])
  const snapshot =
    row.bankId !== null && row.bankVersion !== null
      ? graded(
          examItemsAtVersion({ workspaceId: row.workspaceId }, row.bankId, row.bankVersion, db),
        )
      : []
  if (snapshot.length === 0) {
    const current =
      (
        db.select().from(courses).where(eq(courses.id, courseId)).all()[0]
          ?.spec as LhcfCourse | null
      )?.finalExam?.exercises.length ?? 0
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
  const current = graded(
    examItemsForCourse({ workspaceId: courseWorkspaceId(courseId, db) }, courseId, db)?.items ??
      null,
  )
  const inBank = new Set((current.length > 0 ? current : snapshot).map((i) => i.key))
  return {
    ids: row.results.map((_, i) => snapshot[i]?.key ?? null),
    unitOf,
    inBank: (key) => inBank.has(key),
  }
}

/**
 * One attempt reviewed question by question. A question that is no longer in the exam is shown as
 * removed rather than hidden. The learner's own answers are shown where the attempt kept them (migration 724); earlier rows show none.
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
):
  | { ok: true; lines: (ReviewLine & { answer: unknown })[] }
  | { ok: false; error: 'not_found' | 'review_expired' } {
  const row = storedAttempts(courseId, db, learner).find((r) => r.id === attemptId)
  if (!row) return { ok: false, error: 'not_found' }
  if (now - Date.parse(row.takenAt) > REVIEW_DAYS * DAY)
    return { ok: false, error: 'review_expired' }
  const { ids, unitOf, inBank } = reviewLookup(row, courseId, db)
  const lines = reviewAttempt(row.results, ids, unitOf, inBank)
  // The learner's own answers, by line. Null where none were kept: a row written before migration 724.
  const answers = row.answers
  return {
    ok: true,
    lines: lines.map((l) => ({ ...l, answer: answers ? (answers[l.index] ?? null) : null })),
  }
}

/** How long a learner has to take a deleted attempt back (LMS-228). */
export const UNDO_WINDOW_MS = 10_000

export interface DeletionPreview {
  /** The attempt being deleted, or null when every attempt of the course is. */
  attemptId: number | null
  /** What goes, newest first, so the confirm can name the scores. */
  deleting: { id: number; score: number }[]
  /** The best score now, and the best one left afterwards: that is what the confirm states is lost. */
  bestBefore: number | null
  bestAfter: number | null
  losesBest: boolean
  /** Attempts left after the delete, which is what the retake limit counts. */
  remaining: number
  /** An issued certificate is a snapshot: the delete leaves it alone, and the confirm can say so. */
  certificateIssued: boolean
}

const bestOf = (rows: { score: number }[]): number | null =>
  rows.length ? Math.max(...rows.map((r) => r.score)) : null

/**
 * What a delete would cost, before it happens (LMS-228). `attemptId` null means every attempt of the
 * course. The learner's own rows are the only ones this can name: another learner's attempt answers
 * not_found, the same as the reads above.
 */
export function previewExamAttemptDeletion(
  courseId: number,
  attemptId: number | null,
  db: LearningHubDB = getDb(),
  learner?: string | null,
): { ok: true; preview: DeletionPreview } | { ok: false; error: 'not_found' } {
  const rows = storedAttempts(courseId, db, learner)
  const target = attemptId === null ? rows : rows.filter((r) => r.id === attemptId)
  if (target.length === 0) return { ok: false, error: 'not_found' }
  const doomed = new Set(target.map((r) => r.id))
  const left = rows.filter((r) => !doomed.has(r.id))
  const bestBefore = bestOf(rows)
  const bestAfter = bestOf(left)
  const certificateIssued =
    learner != null &&
    db
      .select({ id: certificates.id })
      .from(certificates)
      .where(
        and(
          eq(certificates.courseId, courseId),
          eq(certificates.userId, learner),
          eq(certificates.state, 'issued'),
          inCurriculumWorkspace(certificates.workspaceId, courseWorkspaceId(courseId, db)),
        ),
      )
      .all().length > 0
  return {
    ok: true,
    preview: {
      attemptId,
      deleting: target
        .slice()
        .reverse()
        .map((r) => ({ id: r.id, score: r.score })),
      bestBefore,
      bestAfter,
      losesBest: bestBefore !== null && (bestAfter === null || bestBefore > bestAfter),
      remaining: left.length,
      certificateIssued,
    },
  }
}

export type DeleteAttemptFailure = 'not_found'

/**
 * Delete one attempt, or every attempt of the course when `attemptId` is null (LMS-228). The row keeps
 * its id and its time and is only marked, so the undo inside the window restores the same row rather
 * than a copy of it. An issued certificate is a snapshot and is not touched.
 */
export function deleteExamAttempts(
  courseId: number,
  attemptId: number | null,
  learner: string | null,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
):
  | {
      ok: true
      ids: number[]
      bestBefore: number | null
      bestAfter: number | null
      undoUntil: number
    }
  | { ok: false; error: DeleteAttemptFailure } {
  const found = previewExamAttemptDeletion(courseId, attemptId, db, learner)
  if (!found.ok) return found
  const ids = found.preview.deleting.map((d) => d.id)
  const undoUntil = now + UNDO_WINDOW_MS
  withTransaction((tx) => {
    tx.update(courseExamAttempts)
      .set({ deletedAt: new Date(now).toISOString() })
      .where(
        and(
          eq(courseExamAttempts.courseId, courseId),
          inArray(courseExamAttempts.id, ids),
          inCurriculumWorkspace(courseExamAttempts.workspaceId, courseWorkspaceId(courseId, db)),
        ),
      )
      .run()
    // A learner's record disappearing with no row is the thing the chain exists to prevent. The row
    // is keyed to the learner and says which attempts went, what the best score was before and after,
    // and how long the delete can be taken back.
    if (learner) {
      appendAuditEvent(tx as unknown as LearningHubDB, {
        scope: 'principal',
        scopeKey: learner,
        workspaceId: null,
        actor: learner,
        action: 'exam_attempt.deleted',
        target: String(courseId),
        oldValue: { bestScore: found.preview.bestBefore },
        newValue: {
          attemptIds: ids,
          bestScore: found.preview.bestAfter,
          undoUntil,
        },
      })
    }
  }, db)
  return {
    ok: true,
    ids,
    bestBefore: found.preview.bestBefore,
    bestAfter: found.preview.bestAfter,
    undoUntil,
  }
}

/**
 * Take a delete back inside the ten seconds (LMS-228). A row whose course was deleted in the meantime
 * is gone with it and is simply not among the rows found, so an undo can never resurrect it.
 */
export function undoDeleteExamAttempts(
  courseId: number,
  ids: number[],
  learner: string | null,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; restored: number } | { ok: false; error: 'window_passed' } {
  if (ids.length === 0) return { ok: true, restored: 0 }
  const since = new Date(now - UNDO_WINDOW_MS).toISOString()
  const rows = db
    .select()
    .from(courseExamAttempts)
    .where(
      and(
        eq(courseExamAttempts.courseId, courseId),
        inArray(courseExamAttempts.id, ids),
        inCurriculumWorkspace(courseExamAttempts.workspaceId, courseWorkspaceId(courseId, db)),
      ),
    )
    .all()
  const visible = learner
    ? unattributedInViewOf(learner, db)
      ? rows.filter((r) => r.learnerId === learner || r.learnerId === null)
      : rows.filter((r) => r.learnerId === learner)
    : rows
  const inWindow = visible.filter((r) => r.deletedAt !== null && r.deletedAt >= since)
  if (inWindow.length === 0) return { ok: false, error: 'window_passed' }
  const restored = inWindow.map((r) => r.id)
  withTransaction((tx) => {
    tx.update(courseExamAttempts)
      .set({ deletedAt: null })
      .where(
        and(
          eq(courseExamAttempts.courseId, courseId),
          inArray(courseExamAttempts.id, restored),
          inCurriculumWorkspace(courseExamAttempts.workspaceId, courseWorkspaceId(courseId, db)),
        ),
      )
      .run()
    // An undo that leaves no trace is indistinguishable from a delete that never happened, which is
    // exactly the reading a dispute must not be able to make.
    if (learner) {
      appendAuditEvent(tx as unknown as LearningHubDB, {
        scope: 'principal',
        scopeKey: learner,
        workspaceId: null,
        actor: learner,
        action: 'exam_attempt.delete_undone',
        target: String(courseId),
        oldValue: { deleted: restored },
        newValue: { deleted: [], restored: restored.length },
      })
    }
  }, db)
  return { ok: true, restored: inWindow.length }
}
