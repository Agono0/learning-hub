/**
 * Course prerequisite persistence (spec LMS-208, LMS-209, LMS-200). The rules live in
 * `@learning-hub/core/courses`; this file reads and writes `course_prerequisites`,
 * `course_prerequisite_exceptions` and `course_notices_sent` and applies those rules.
 */
import { and, eq, inArray, sql } from 'drizzle-orm'
import {
  canDeleteCourse,
  conditionChangeImpact,
  learnerTrackOrder,
  trackOrderMismatches,
  validateNewPrerequisite,
  type ConditionChangeImpact,
  type CoursePrerequisite,
  type CourseRecords,
  type DeleteDecision,
  type EnrolledLearner,
  type PrerequisiteCondition,
  type PrerequisiteError,
  type TrackMember,
  type TrackOrderMismatch,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import { courseRecords } from './lifecycle'
import { courseWorkspaceId, deleteCourse } from './curriculum'
import {
  courseNoticesSent,
  coursePrerequisiteExceptions,
  coursePrerequisites,
  courses,
  decks,
  enrollments,
  tracks,
} from '../schema'
import { withTransaction } from '../transaction'

/** All prerequisite edges, as the core rules expect them. */
export function listCoursePrerequisites(database?: LearningHubDB): CoursePrerequisite[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(coursePrerequisites)
    .all()
    .map((r) => ({
      courseId: String(r.courseId),
      requiresCourseId: String(r.requiresCourseId),
      condition: r.condition,
    }))
}

export type AddPrerequisiteResult =
  | { ok: true; id: number }
  | { ok: false; error: PrerequisiteError | { code: 'unknown_course'; courseId: string } }

/** Adds a prerequisite after the core checks: condition, self, duplicate and cycle. */
export function addCoursePrerequisite(
  input: { courseId: number; requiresCourseId: number; condition: string },
  now: number = Date.now(),
  database?: LearningHubDB,
): AddPrerequisiteResult {
  const db = database ?? getDb()
  const known = db
    .select({ id: courses.id })
    .from(courses)
    .where(inArray(courses.id, [input.courseId, input.requiresCourseId]))
    .all()
    .map((r) => r.id)
  for (const id of [input.courseId, input.requiresCourseId]) {
    if (!known.includes(id))
      return { ok: false, error: { code: 'unknown_course', courseId: String(id) } }
  }
  const error = validateNewPrerequisite(listCoursePrerequisites(db), {
    courseId: String(input.courseId),
    requiresCourseId: String(input.requiresCourseId),
    condition: input.condition,
  })
  if (error) return { ok: false, error }
  const row = db
    .insert(coursePrerequisites)
    .values({
      courseId: input.courseId,
      requiresCourseId: input.requiresCourseId,
      condition: input.condition as PrerequisiteCondition,
      createdAt: now,
    })
    .returning({ id: coursePrerequisites.id })
    .all()[0]!
  return { ok: true, id: row.id }
}

export function removeCoursePrerequisite(
  courseId: number,
  requiresCourseId: number,
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  return (
    db
      .delete(coursePrerequisites)
      .where(
        and(
          eq(coursePrerequisites.courseId, courseId),
          eq(coursePrerequisites.requiresCourseId, requiresCourseId),
        ),
      )
      .run().changes > 0
  )
}

/** The count shown before a condition change is saved. Reads only, writes nothing. */
export function previewConditionChange(
  courseId: number,
  requiresCourseId: number,
  to: PrerequisiteCondition,
  learners: EnrolledLearner[],
  database?: LearningHubDB,
): ConditionChangeImpact | null {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(coursePrerequisites)
    .where(
      and(
        eq(coursePrerequisites.courseId, courseId),
        eq(coursePrerequisites.requiresCourseId, requiresCourseId),
      ),
    )
    .all()[0]
  if (!row) return null
  return conditionChangeImpact(row.condition, to, learners)
}

/**
 * Applies a condition change. Learners who met the old condition and fail the new one get a
 * recorded exception, and each affected learner gets one notice row, never a second.
 */
export function applyConditionChange(
  courseId: number,
  requiresCourseId: number,
  to: PrerequisiteCondition,
  learners: EnrolledLearner[],
  now: number = Date.now(),
  database?: LearningHubDB,
): { impact: ConditionChangeImpact; noticesQueued: string[] } | null {
  const db = database ?? getDb()
  const impact = previewConditionChange(courseId, requiresCourseId, to, learners, db)
  if (!impact) return null
  withTransaction((tx) => {
    for (const userId of impact.keepAsException) {
      tx.insert(coursePrerequisiteExceptions)
        .values({ courseId, userId, grantedAt: now, reason: `condition changed to ${to}` })
        .onConflictDoNothing()
        .run()
    }
    tx.update(coursePrerequisites)
      .set({ condition: to })
      .where(
        and(
          eq(coursePrerequisites.courseId, courseId),
          eq(coursePrerequisites.requiresCourseId, requiresCourseId),
        ),
      )
      .run()
  }, db)
  const noticesQueued: string[] = []
  for (const userId of impact.keepAsException) {
    const r = db
      .insert(courseNoticesSent)
      .values({ courseId, userId, kind: 'prerequisite_changed', sentAt: now })
      .onConflictDoNothing()
      .run()
    if (r.changes > 0) noticesQueued.push(userId)
  }
  return { impact, noticesQueued }
}

export function listPrerequisiteExceptions(courseId: number, database?: LearningHubDB): string[] {
  const db = database ?? getDb()
  return db
    .select({ userId: coursePrerequisiteExceptions.userId })
    .from(coursePrerequisiteExceptions)
    .where(eq(coursePrerequisiteExceptions.courseId, courseId))
    .all()
    .map((r) => r.userId)
    .sort()
}

/**
 * Refuses with the dependent list; deletes the course only when nothing requires it and nothing
 * recorded happened in it (LMS-183). Every delete path goes through this one.
 */
export function deleteCourseGuarded(
  courseId: number,
  database?: LearningHubDB,
): DeleteDecision & { records?: CourseRecords } {
  const db = database ?? getDb()
  const decision = canDeleteCourse(String(courseId), listCoursePrerequisites(db))
  if (!decision.allowed) return decision
  const records = courseRecords(courseId, db)
  const recorded =
    records.certificates + records.submissions + records.examAttempts + records.learners
  if (recorded > 0) return { allowed: false, dependents: [], records }
  deleteCourse({ workspaceId: courseWorkspaceId(courseId, db) }, courseId, db)
  return decision
}

// ── LMS-211: the reach list on a shared deck ─────────────────────────────────

export interface DeckReachEntry {
  courseId: string
  title: string
  language: string | null
  learnerCount: number
}

/**
 * Who an edit to this deck reaches, before it is saved (LMS-211 rule 3): every course that
 * points at the deck by `courses.deckId`, with the active learners behind each. Returns null
 * when the deck does not exist, so the editor can say so instead of showing an empty list.
 */
export function deckReachFor(deckId: number, database?: LearningHubDB): DeckReachEntry[] | null {
  const db = database ?? getDb()
  const deck = db.select({ id: decks.id }).from(decks).where(eq(decks.id, deckId)).get()
  if (!deck) return null
  const using = db
    .select({
      courseId: courses.id,
      title: courses.title,
      language: courses.language,
    })
    .from(courses)
    .where(eq(courses.deckId, deckId))
    .all()
  if (using.length === 0) return []
  const counts = db
    .select({ courseId: enrollments.courseId, learners: sql<number>`count(*)` })
    .from(enrollments)
    .where(
      and(
        inArray(
          enrollments.courseId,
          using.map((c) => c.courseId),
        ),
        eq(enrollments.state, 'active'),
      ),
    )
    .groupBy(enrollments.courseId)
    .all()
  const byCourse = new Map(counts.map((c) => [c.courseId, Number(c.learners)]))
  return using.map((c) => ({
    courseId: String(c.courseId),
    title: c.title,
    language: c.language ?? null,
    learnerCount: byCourse.get(c.courseId) ?? 0,
  }))
}

// ── LMS-212: a track's order against its courses' prerequisites ──────────────

/**
 * The track's courses in their stored order, plus the order a learner walks (prerequisites
 * first) and every prerequisite the stored order contradicts (LMS-212 rules 1 and 2).
 * Returns null when the track does not exist.
 */
export function trackOrderView(
  trackId: number,
  database?: LearningHubDB,
): {
  trackId: number
  title: string
  members: TrackMember[]
  learnerOrder: TrackMember[]
  mismatches: TrackOrderMismatch[]
} | null {
  const db = database ?? getDb()
  const track = db
    .select({ id: tracks.id, title: tracks.title })
    .from(tracks)
    .where(eq(tracks.id, trackId))
    .get()
  if (!track) return null
  const members: TrackMember[] = db
    .select({ courseId: courses.id, title: courses.title, position: courses.order })
    .from(courses)
    .where(eq(courses.trackId, trackId))
    .all()
    .map((c) => ({ courseId: String(c.courseId), title: c.title, position: c.position }))
    .sort((a, b) => a.position - b.position || a.title.localeCompare(b.title))
  const prerequisites = listCoursePrerequisites(db)
  return {
    trackId: track.id,
    title: track.title,
    members,
    learnerOrder: learnerTrackOrder(members, prerequisites),
    mismatches: trackOrderMismatches(members, prerequisites),
  }
}
