/**
 * Course enrolment persistence (spec LMS-083). The rules live in `@learning-hub/core/courses`;
 * this file reads and writes `enrollments` and the three course columns that decide who may enrol
 * (published, archived, enrolment mode). Enrolment never charges anything, so no row here has a
 * price or a payment field.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  approveRequest,
  availability,
  enrol,
  leave,
  leaveStatement,
  lessonAccess,
  progressReadable,
  type CourseForEnrolment,
  type EnrolmentAvailability,
  type EnrolmentErrorCode,
  type EnrolmentMode,
  type EnrolmentRecord,
  type EnrolmentState,
  type LessonAccess,
  importDependencyReport,
  publishLanguageProblem,
} from '@learning-hub/core/courses'
import { itemsSinceLastPublish } from '@learning-hub/core/authoring/log'
import { getDb, type LearningHubDB } from '../client'
import { appendAuthoringLog, listAuthoringLog } from './authoring-log'
import { requireContentScope, type ContentScope } from './content-scope'
import { courseReadable, inCurriculumWorkspace, type CourseReadScope } from './curriculum-scope'
import { courses, enrollments } from '../schema'
import { courseIsUnstaffed, unstaffedCourseIds } from './course-teachers'

export type EnrolmentFailure = EnrolmentErrorCode | 'unknown_course'

function factsOf(
  row: {
    publishedAt: number | null
    archivedAt: number | null
    enrollmentMode: EnrolmentMode
  },
  unstaffed = false,
): CourseForEnrolment {
  return {
    published: row.publishedAt !== null,
    archived: row.archivedAt !== null,
    mode: row.enrollmentMode,
    // No teacher is left: the course stays listed and readable, and new enrolments pause (LMS-205).
    unstaffed,
  }
}

function recordOf(row: typeof enrollments.$inferSelect | undefined): EnrolmentRecord | null {
  if (!row) return null
  return {
    state: row.state,
    enrolledAt: row.enrolledAt,
    requestedAt: row.requestedAt,
    leftAt: row.leftAt,
    lastActivityAt: row.lastActivityAt,
  }
}

export function enrolmentOf(
  courseId: number,
  userId: string,
  database?: LearningHubDB,
): EnrolmentRecord | null {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.courseId, courseId), eq(enrollments.userId, userId)))
    .all()[0]
  return recordOf(row)
}

export interface CourseEnrolmentView {
  courseId: number
  title: string
  /** The language the lessons are written in, so the enrol screen can state a mismatch (LMS-185). */
  language: string | null
  availability: EnrolmentAvailability
  record: EnrolmentRecord | null
  /** The sentence the course page states about leaving, before the learner acts. */
  leaveStatement: string
  lessonAccess: LessonAccess
}

/** What the course page needs: the rule stated before the action, and the learner's own state. */
export function courseEnrolmentView(
  courseId: number,
  userId: string,
  now: number = Date.now(),
  database?: LearningHubDB,
  scope?: CourseReadScope,
): CourseEnrolmentView | null {
  const db = database ?? getDb()
  // The course the view is about is read under the catalogue rule, so an id from another named
  // workspace answers the same null as an id that names nothing (#7089).
  const row = db
    .select()
    .from(courses)
    .where(and(eq(courses.id, courseId), scope ? courseReadable(scope) : undefined))
    .all()[0]
  if (!row) return null
  const facts = factsOf(row, courseIsUnstaffed(courseId, db))
  const record = enrolmentOf(courseId, userId, db)
  return {
    courseId,
    title: row.title,
    language: row.language ?? null,
    availability: availability(facts, record),
    record,
    leaveStatement: leaveStatement(),
    lessonAccess: lessonAccess(facts, record, now),
  }
}

export type EnrolOutcome =
  | { ok: true; state: 'active' | 'requested'; at: number; restarted: boolean }
  | { ok: false; error: { code: EnrolmentFailure } }

/** One action for an open course, a request with a time for a course by approval. */
export function enrolInCourse(
  input: { courseId: number; userId: string; invited?: boolean },
  now: number = Date.now(),
  database?: LearningHubDB,
): EnrolOutcome {
  const db = database ?? getDb()
  const row = db.select().from(courses).where(eq(courses.id, input.courseId)).all()[0]
  if (!row) return { ok: false, error: { code: 'unknown_course' } }
  const facts = {
    ...factsOf(row, courseIsUnstaffed(input.courseId, db)),
    invited: input.invited,
  }
  const decision = enrol(facts, enrolmentOf(input.courseId, input.userId, db), now)
  if (!decision.ok) return decision
  const values = {
    state: decision.state,
    enrolledAt: decision.state === 'active' ? now : null,
    requestedAt: decision.state === 'requested' ? now : null,
    leftAt: null,
    lastActivityAt: now,
  }
  const existing = db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.courseId, input.courseId), eq(enrollments.userId, input.userId)))
    .all()[0]
  if (existing) {
    db.update(enrollments).set(values).where(eq(enrollments.id, existing.id)).run()
  } else {
    db.insert(enrollments)
      .values({ courseId: input.courseId, userId: input.userId, ...values })
      .run()
  }
  return decision
}

function transition(
  input: { courseId: number; userId: string },
  now: number,
  db: LearningHubDB,
  decide: (
    record: EnrolmentRecord | null,
  ) => { ok: true } | { ok: false; error: { code: EnrolmentErrorCode } },
  values: (at: number) => Partial<typeof enrollments.$inferInsert>,
): { ok: true; at: number } | { ok: false; error: { code: EnrolmentFailure } } {
  const record = enrolmentOf(input.courseId, input.userId, db)
  const decision = decide(record)
  if (!decision.ok) return decision
  db.update(enrollments)
    .set(values(now))
    .where(and(eq(enrollments.courseId, input.courseId), eq(enrollments.userId, input.userId)))
    .run()
  return { ok: true, at: now }
}

/** A learner leaves; their progress stays readable for the stated window. */
export function leaveCourse(
  input: { courseId: number; userId: string },
  now: number = Date.now(),
  database?: LearningHubDB,
): { ok: true; at: number } | { ok: false; error: { code: EnrolmentFailure } } {
  const db = database ?? getDb()
  return transition(
    input,
    now,
    db,
    (record) => leave(record, now),
    (at) => ({
      state: 'left',
      leftAt: at,
      lastActivityAt: at,
    }),
  )
}

/** A teacher approves a request; the request time stays as the record of asking. */
export function approveEnrolment(
  input: { courseId: number; userId: string },
  now: number = Date.now(),
  database?: LearningHubDB,
): { ok: true; at: number } | { ok: false; error: { code: EnrolmentFailure } } {
  const db = database ?? getDb()
  return transition(
    input,
    now,
    db,
    (record) => approveRequest(record, now),
    (at) => ({
      state: 'active',
      enrolledAt: at,
      lastActivityAt: at,
    }),
  )
}

/** Bumps the activity time so the learner's list shows which course they touched last. */
export function touchEnrolment(
  courseId: number,
  userId: string,
  now: number = Date.now(),
  database?: LearningHubDB,
): void {
  const db = database ?? getDb()
  db.update(enrollments)
    .set({ lastActivityAt: now })
    .where(and(eq(enrollments.courseId, courseId), eq(enrollments.userId, userId)))
    .run()
}

export interface LearnerCourseRow {
  courseId: number
  title: string
  state: EnrolmentState
  enrolledAt: number | null
  leftAt: number | null
  lastActivityAt: number | null
  /** False once the leave window has passed, so the list can say the progress is gone. */
  progressReadable: boolean
}

/** Every course this learner is enrolled in, requested or recently left, newest activity first. */
export function listLearnerCourses(
  userId: string,
  now: number = Date.now(),
  database?: LearningHubDB,
): LearnerCourseRow[] {
  const db = database ?? getDb()
  return db
    .select({
      courseId: enrollments.courseId,
      title: courses.title,
      state: enrollments.state,
      enrolledAt: enrollments.enrolledAt,
      leftAt: enrollments.leftAt,
      lastActivityAt: enrollments.lastActivityAt,
    })
    .from(enrollments)
    .innerJoin(courses, eq(courses.id, enrollments.courseId))
    .where(eq(enrollments.userId, userId))
    .orderBy(desc(enrollments.lastActivityAt))
    .all()
    .map((row) => ({
      ...row,
      progressReadable: progressReadable(
        {
          state: row.state,
          enrolledAt: row.enrolledAt,
          requestedAt: null,
          leftAt: row.leftAt,
          lastActivityAt: row.lastActivityAt,
        },
        now,
      ),
    }))
}

/** The catalogue a learner browses: published, not archived, so a draft course never appears. */
export function listEnrolableCourses(
  scope: ContentScope,
  database?: LearningHubDB,
): {
  courseId: number
  title: string
  availability: EnrolmentAvailability
  unstaffed: boolean
}[] {
  const db = database ?? getDb()
  const unstaffed = unstaffedCourseIds(db)
  return db
    .select()
    .from(courses)
    .where(
      inCurriculumWorkspace(
        courses.workspaceId,
        requireContentScope(scope, 'listEnrolableCourses'),
      ),
    )
    .orderBy(desc(courses.publishedAt))
    .all()
    .filter((row) => row.publishedAt !== null && row.archivedAt === null)
    .map((row) => ({
      courseId: row.id,
      title: row.title,
      availability: availability(factsOf(row, unstaffed.has(row.id))),
      unstaffed: unstaffed.has(row.id),
    }))
}

/** The teacher's side of the same state, for the course's enrolment list. */
export function listCourseEnrolments(
  courseId: number,
  database?: LearningHubDB,
): {
  userId: string
  state: EnrolmentState
  requestedAt: number | null
  enrolledAt: number | null
}[] {
  const db = database ?? getDb()
  return db
    .select({
      userId: enrollments.userId,
      state: enrollments.state,
      requestedAt: enrollments.requestedAt,
      enrolledAt: enrollments.enrolledAt,
    })
    .from(enrollments)
    .where(eq(enrollments.courseId, courseId))
    .all()
}

/** Sets who may enrol; the course page states it before the learner tries. */
export function setCourseEnrolmentMode(
  courseId: number,
  mode: EnrolmentMode,
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  const row = db
    .update(courses)
    .set({ enrollmentMode: mode })
    .where(eq(courses.id, courseId))
    .returning({ id: courses.id })
    .all()[0]
  return Boolean(row)
}

export type PublishResult =
  | { ok: true; publishedAt: number }
  | {
      ok: false
      code: 'unknown_course' | 'language_required' | 'unresolved_prerequisite'
      field?: 'language'
      /** The prerequisite slugs the app does not have (LMS-213), when that is the refusal. */
      missing?: string[]
    }

/**
 * Publishing is what makes a course listed and enrolable, so it is also where the language is
 * required: a course that never stated the language its lessons are written in cannot be published,
 * and the refusal names the field rather than the screen (LMS-184 rule 4).
 */
export function publishCourse(
  courseId: number,
  now: number = Date.now(),
  database?: LearningHubDB,
  /** Who published, for the change log (LMS-167). Omitted by callers that have no actor. */
  actorId?: string,
): PublishResult {
  const db = database ?? getDb()
  const existing = db
    .select({
      language: courses.language,
      slug: courses.slug,
      spec: courses.spec,
      workspaceId: courses.workspaceId,
    })
    .from(courses)
    .where(eq(courses.id, courseId))
    .get()
  if (existing === undefined) return { ok: false, code: 'unknown_course' }
  const problem = publishLanguageProblem(existing.language)
  if (problem !== null) return { ok: false, code: problem.code, field: problem.field }
  // LMS-213 rule 2: a course imported with a prerequisite this app does not have stays a draft,
  // and publishing is refused with the missing prerequisite named. The slugs come from the
  // document, so a course rebuilt from rows (which states none) publishes as before.
  const declared = existing.spec?.requiresCourses ?? []
  if (declared.length > 0) {
    // #8266: a slug is unique inside its workspace, so a declared prerequisite resolves against the
    // slugs of the course's own scope. Against every slug in the install, a course in one workspace
    // resolved against another workspace's course with the same name.
    const knownSlugs = db
      .select({ slug: courses.slug })
      .from(courses)
      .where(inCurriculumWorkspace(courses.workspaceId, existing.workspaceId ?? null))
      .all()
      .map((r) => r.slug)
      .filter((slug): slug is string => Boolean(slug))
    const report = importDependencyReport(
      { requiresCourses: declared },
      { courses: knownSlugs, banks: [] },
    )
    const missing = report.unresolved.filter((u) => u.kind === 'course').map((u) => u.name)
    if (missing.length > 0) return { ok: false, code: 'unresolved_prerequisite', missing }
  }
  const row = db
    .update(courses)
    .set({ publishedAt: now })
    .where(eq(courses.id, courseId))
    .returning({ id: courses.id })
    .all()[0]
  if (!row) return { ok: false, code: 'unknown_course' }
  // LMS-167 rule 8: a successful publish writes exactly one row, and a refused publish writes
  // none, because this runs after the update and after every refusal above.
  if (actorId) {
    const version = existing.spec?.version ?? null
    const at = new Date(now).toISOString()
    // Read before the publish row is written: after it, "since the last publish" would be empty.
    const items = itemsSinceLastPublish(listAuthoringLog(courseId, db))
    appendAuthoringLog(
      {
        courseId,
        version,
        actorId,
        action: 'published',
        targetKind: 'course',
        targetId: String(courseId),
        at,
      },
      db,
    )
    // Rule 8: the publish names the items it put live. They are the ones the log recorded since
    // the previous publish, each named once, so the publish row and the item rows under it read as
    // one event. A publish with nothing logged since the last one writes only its own row.
    for (const item of items) {
      appendAuthoringLog(
        {
          courseId,
          version,
          actorId,
          action: 'published_item',
          targetKind: item.kind,
          targetId: item.id,
          at,
        },
        db,
      )
    }
  }
  return { ok: true, publishedAt: now }
}

/** Archiving keeps enrolled learners' progress readable and opens no new lesson. */
export function archiveCourse(
  courseId: number,
  now: number = Date.now(),
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  const row = db
    .update(courses)
    .set({ archivedAt: now })
    .where(eq(courses.id, courseId))
    .returning({ id: courses.id })
    .all()[0]
  return Boolean(row)
}
