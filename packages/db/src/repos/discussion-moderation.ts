/**
 * Moderating a course discussion (spec 20.9, LMS-103). The rules live in
 * `packages/core/src/discussion/moderation.ts`; this file stores the three things they need kept:
 * the removal, the appeal and the report.
 *
 * A removal keeps no content, so the audit row cannot leak what it put away, and it empties the item
 * in the same transaction: the placeholder a reader sees is the reason code, not a body with a flag
 * beside it. Removing an accepted answer unaccepts it there and then, so the question is unanswered
 * again the moment the removal lands rather than when something later notices.
 */
import { and, desc, eq, isNull } from 'drizzle-orm'
import {
  appeal,
  remove,
  reportRoute,
  type Appeal,
  type ItemKind,
  type Reason,
  type Removal,
} from '@learning-hub/core/discussion'
import { getDb, type LearningHubDB } from '../client'
import { withTransaction } from '../transaction'
import {
  courseAnswers,
  courseQuestions,
  discussionAppeals,
  discussionRemovals,
  discussionReports,
  type DiscussionAppealRow,
  type DiscussionRemovalRow,
  type DiscussionReportRow,
} from '../schema'
import { newDiscussionId } from './discussion-questions'
import { listTeachingRoster } from './course-teachers'

function removalOf(row: DiscussionRemovalRow): Removal {
  return {
    itemId: row.itemId,
    itemKind: row.itemKind,
    courseId: String(row.courseId),
    reason: row.reason,
    actorId: row.actorId,
    at: row.createdAt,
  }
}

export type RemoveItemFailure =
  | 'not-a-teacher-of-this-course'
  | 'unknown-reason'
  | 'not-found'
  | 'wrong-course'
  | 'already-removed'

/**
 * A teacher removes an item in their own course. `teacherCourseIds` is the list of courses this
 * actor currently teaches, read from the roster by the route; the rule module is what refuses a
 * course outside it, so the check has one home.
 */
export function discussionRemoveItem(
  input: {
    itemId: string
    itemKind: ItemKind
    courseId: number
    reason: string
    actorId: string
    teacherCourseIds: readonly string[]
    at?: number
  },
  db: LearningHubDB = getDb(),
): { ok: true; removal: Removal } | { ok: false; refused: RemoveItemFailure } {
  const at = input.at ?? Date.now()
  const item =
    input.itemKind === 'question'
      ? db.select().from(courseQuestions).where(eq(courseQuestions.id, input.itemId)).all()[0]
      : db.select().from(courseAnswers).where(eq(courseAnswers.id, input.itemId)).all()[0]
  if (!item) return { ok: false, refused: 'not-found' }
  const itemCourseId =
    input.itemKind === 'question'
      ? (item as typeof courseQuestions.$inferSelect).courseId
      : questionCourseOf((item as typeof courseAnswers.$inferSelect).questionId, db)
  if (itemCourseId !== input.courseId) return { ok: false, refused: 'wrong-course' }
  if (item.removedAt !== null) return { ok: false, refused: 'already-removed' }
  const decided = remove({
    itemId: input.itemId,
    itemKind: input.itemKind,
    courseId: String(input.courseId),
    reason: input.reason,
    actorId: input.actorId,
    at,
    actorCourseIds: input.teacherCourseIds,
  })
  if (!decided.ok) return { ok: false, refused: decided.refused }
  const id = newDiscussionId('rm')
  withTransaction((tx) => {
    tx.insert(discussionRemovals)
      .values({
        id,
        itemId: input.itemId,
        itemKind: input.itemKind,
        courseId: input.courseId,
        reason: decided.removal.reason,
        actorId: input.actorId,
        createdAt: at,
      })
      .run()
    if (input.itemKind === 'question') {
      tx.update(courseQuestions)
        .set({ body: '', removedAt: at })
        .where(eq(courseQuestions.id, input.itemId))
        .run()
    } else {
      // The body goes and the accepted mark goes with it: the question is unanswered again.
      tx.update(courseAnswers)
        .set({ body: '', removedAt: at, accepted: false })
        .where(eq(courseAnswers.id, input.itemId))
        .run()
    }
  }, db)
  return { ok: true, removal: decided.removal }
}

/** The course a question sits in, for an answer's removal check. */
function questionCourseOf(questionId: string, db: LearningHubDB): number | null {
  return (
    db
      .select({ courseId: courseQuestions.courseId })
      .from(courseQuestions)
      .where(eq(courseQuestions.id, questionId))
      .all()[0]?.courseId ?? null
  )
}

export function removalFor(
  itemId: string,
  itemKind: ItemKind,
  db: LearningHubDB = getDb(),
): DiscussionRemovalRow | null {
  return (
    db
      .select()
      .from(discussionRemovals)
      .where(and(eq(discussionRemovals.itemId, itemId), eq(discussionRemovals.itemKind, itemKind)))
      .all()[0] ?? null
  )
}

export function appealsFor(removalId: string, db: LearningHubDB = getDb()): DiscussionAppealRow[] {
  return db.select().from(discussionAppeals).where(eq(discussionAppeals.removalId, removalId)).all()
}

function appealOf(row: DiscussionAppealRow, removalAt: number): Appeal {
  return { removalAt, askedAt: row.askedAt, state: row.state }
}

/**
 * The removed item's author appeals once, within fourteen days, to the course publisher. Both the
 * window and the "once" are the rule module's decision; the database holds the second one as a
 * unique index, so two requests racing the same appeal end with one row.
 */
export function appealRemoval(
  input: { removalId: string; appellantId: string; at?: number },
  db: LearningHubDB = getDb(),
):
  | { ok: true; appeal: Appeal }
  | { ok: false; refused: 'not-found' | 'not-yours' | 'too-late' | 'already-appealed' } {
  const at = input.at ?? Date.now()
  const removal = db
    .select()
    .from(discussionRemovals)
    .where(eq(discussionRemovals.id, input.removalId))
    .all()[0]
  if (!removal) return { ok: false, refused: 'not-found' }
  const author =
    removal.itemKind === 'question'
      ? db
          .select({ authorId: courseQuestions.authorId })
          .from(courseQuestions)
          .where(eq(courseQuestions.id, removal.itemId))
          .all()[0]?.authorId
      : db
          .select({ authorId: courseAnswers.authorId })
          .from(courseAnswers)
          .where(eq(courseAnswers.id, removal.itemId))
          .all()[0]?.authorId
  if (author !== input.appellantId) return { ok: false, refused: 'not-yours' }
  const existing = appealsFor(removal.id, db)
  const decided = appeal({
    removal: removalOf(removal),
    askedAt: at,
    existing: existing.map((row) => appealOf(row, removal.createdAt)),
  })
  if (!decided.ok) return { ok: false, refused: decided.refused }
  db.insert(discussionAppeals)
    .values({
      id: newDiscussionId('ap'),
      removalId: removal.id,
      courseId: removal.courseId,
      appellantId: input.appellantId,
      askedAt: at,
      state: 'asked',
    })
    .run()
  return decided
}

/** The publisher's answer to an appeal. The row keeps who decided and when, never a body. */
export function discussionDecideAppeal(
  input: { appealId: string; courseId: number; actorId: string; at?: number },
  db: LearningHubDB = getDb(),
): { ok: true } | { ok: false; refused: 'not-found' | 'already-answered' | 'wrong-course' } {
  const at = input.at ?? Date.now()
  const row = db
    .select()
    .from(discussionAppeals)
    .where(eq(discussionAppeals.id, input.appealId))
    .all()[0]
  if (!row) return { ok: false, refused: 'not-found' }
  // The appeal's own course is the one the publisher's standing was checked against (#8245).
  if (row.courseId !== input.courseId) return { ok: false, refused: 'wrong-course' }
  if (row.state === 'answered') return { ok: false, refused: 'already-answered' }
  db.update(discussionAppeals)
    .set({ state: 'answered', decidedAt: at, decidedBy: input.actorId })
    .where(eq(discussionAppeals.id, input.appealId))
    .run()
  return { ok: true }
}

export interface ReportRow {
  id: string
  itemId: string
  itemKind: ItemKind
  reporterId: string
  reason: Reason | null
  at: number
  resolvedAt: number | null
}

function reportOf(row: DiscussionReportRow): ReportRow {
  return {
    id: row.id,
    itemId: row.itemId,
    itemKind: row.itemKind,
    reporterId: row.reporterId,
    reason: row.reason,
    at: row.createdAt,
    resolvedAt: row.resolvedAt,
  }
}

/**
 * A learner reports an item to the course's teachers, not to the app's moderators (LMS-103 rule 8).
 * Reporting the same item twice adds nothing, so a second report is answered as already reported
 * rather than stored twice.
 */
export function reportItem(
  input: {
    itemId: string
    itemKind: ItemKind
    courseId: number
    reporterId: string
    reason?: Reason | null
    at?: number
  },
  db: LearningHubDB = getDb(),
):
  | { ok: true; report: ReportRow; to: { to: 'course-teachers'; ids: string[] } }
  | { ok: false; refused: 'already-reported' | 'wrong-course' } {
  const at = input.at ?? Date.now()
  const courseId =
    input.itemKind === 'question'
      ? (db
          .select({ courseId: courseQuestions.courseId })
          .from(courseQuestions)
          .where(eq(courseQuestions.id, input.itemId))
          .all()[0]?.courseId ?? null)
      : (() => {
          const questionId = db
            .select({ questionId: courseAnswers.questionId })
            .from(courseAnswers)
            .where(eq(courseAnswers.id, input.itemId))
            .all()[0]?.questionId
          return questionId === undefined ? null : questionCourseOf(questionId, db)
        })()
  if (courseId !== input.courseId) return { ok: false, refused: 'wrong-course' }
  const existing = db
    .select()
    .from(discussionReports)
    .where(
      and(
        eq(discussionReports.itemId, input.itemId),
        eq(discussionReports.itemKind, input.itemKind),
        eq(discussionReports.reporterId, input.reporterId),
      ),
    )
    .all()[0]
  if (existing) return { ok: false, refused: 'already-reported' }
  const row: DiscussionReportRow = {
    id: newDiscussionId('rp'),
    itemId: input.itemId,
    itemKind: input.itemKind,
    courseId: input.courseId,
    reporterId: input.reporterId,
    reason: input.reason ?? null,
    createdAt: at,
    resolvedAt: null,
    resolvedBy: null,
  }
  db.insert(discussionReports).values(row).run()
  const teacherIds = listTeachingRoster(input.courseId, db).map((t) => t.teacherId)
  return { ok: true, report: reportOf(row), to: reportRoute({ teacherIds }) }
}

/** The reports a course's teachers still have to look at, newest first. */
export function discussionOpenReports(courseId: number, db: LearningHubDB = getDb()): ReportRow[] {
  return db
    .select()
    .from(discussionReports)
    .where(and(eq(discussionReports.courseId, courseId), isNull(discussionReports.resolvedAt)))
    .orderBy(desc(discussionReports.createdAt))
    .all()
    .map(reportOf)
}

export function resolveReport(
  input: { reportId: string; courseId: number; actorId: string; at?: number },
  db: LearningHubDB = getDb(),
): { ok: true } | { ok: false; refused: 'not-found' | 'wrong-course' } {
  const at = input.at ?? Date.now()
  const row = db
    .select()
    .from(discussionReports)
    .where(eq(discussionReports.id, input.reportId))
    .all()[0]
  if (!row) return { ok: false, refused: 'not-found' }
  // The report's course is the course the caller was checked against, the comparison
  // `discussionRemoveItem` makes one function above (#8245). Without it the roster check named one
  // course and the row came from another.
  if (row.courseId !== input.courseId) return { ok: false, refused: 'wrong-course' }
  db.update(discussionReports)
    .set({ resolvedAt: at, resolvedBy: input.actorId })
    .where(eq(discussionReports.id, input.reportId))
    .run()
  return { ok: true }
}

/** The appeals a course's publisher has to read, oldest first. */
export function discussionOpenAppeals(
  courseId: number,
  db: LearningHubDB = getDb(),
): DiscussionAppealRow[] {
  return db
    .select()
    .from(discussionAppeals)
    .where(and(eq(discussionAppeals.courseId, courseId), eq(discussionAppeals.state, 'asked')))
    .orderBy(desc(discussionAppeals.askedAt))
    .all()
}

/** Removals on a course, newest first, for the record the teachers can read. */
export function courseRemovals(
  courseId: number,
  db: LearningHubDB = getDb(),
): DiscussionRemovalRow[] {
  return db
    .select()
    .from(discussionRemovals)
    .where(eq(discussionRemovals.courseId, courseId))
    .orderBy(desc(discussionRemovals.createdAt))
    .all()
}
