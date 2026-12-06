/**
 * The teacher's side of one course, read from the tables the learner routes already write
 * (LMS-050 to LMS-056). Everything here is derived: nothing is stored by this file.
 *
 * Who may look: a person on the course's teaching roster (owner, co-teacher, assistant), or course
 * staff with no roster row, who act as the owner because the staff capability is what lets them
 * manage the course at all. The power a route asks for is decided by `can` in
 * `@learning-hub/core/teaching/roles`, so the roster screen and these routes cannot disagree.
 *
 * A key is held by that person, not equal to them: the roster branch names a person, so it is the
 * session that takes it, and a key must hold the course-staff capability however its owner is
 * rostered. Without that a `page:read` key minted by a rostered teacher read the whole cohort.
 */
import { eq } from 'drizzle-orm'
import { getDb } from '@learning-hub/db/client'
import { listAssignments, type AssignmentView } from '@learning-hub/db/repos/assignments'
import { teacherRoleOf } from '@learning-hub/db/repos/course-teachers'
import { listCourseEnrolments } from '@learning-hub/db/repos/enrollments'
import { markView } from '@learning-hub/db/repos/marks'
import { listAssignmentSubmissions, type SubmissionView } from '@learning-hub/db/repos/submissions'
import { courses } from '@learning-hub/db/schema/04-curriculum'
import { can, type Power, type Role } from '@learning-hub/core/teaching/roles'
import { ApiError } from '@/lib/api'
import { hasCapability } from '@learning-hub/core/auth/index'
import { COURSE_STAFF_CAPABILITY, courseActor, type CourseActor } from '@/server/curriculum-identity'

const ROLE_OF_ROSTER = {
  owner: 'owner',
  co_teacher: 'co-teacher',
  assistant: 'assistant',
} as const satisfies Record<string, Role>

/**
 * Settle who is asking before any request parameter is read. A route that parses first answers an
 * anonymous caller with a 400 about a parameter it has no business learning the shape of; the
 * refusal has to be an authorization decision, not a validation one.
 */
export async function classroomCaller(req: Request): Promise<CourseActor> {
  return courseActor(req)
}

export function readCourseId(req: Request): number {
  const raw = new URL(req.url).searchParams.get('courseId')
  const id = Number(raw)
  if (raw === null || !Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'pass courseId', undefined, 'missing_course')
  }
  return id
}

export interface ClassroomStaff {
  actor: CourseActor
  role: Role
}

/** The verified caller as staff of this course holding `power`, or a 403 that names what is missing. */
export async function classroomStaff(
  req: Request,
  courseId: number,
  power: Power,
): Promise<ClassroomStaff> {
  const actor = await courseActor(req)
  // A key must hold the course-staff capability itself, however its owner is rostered: the roster
  // names a person, and a key is a narrower credential held by that person, so without this none of
  // its scopes were read and a `page:read` key exported every learner's marks (#2816). A session
  // keeps the roster branch below, which is what lets a co-teacher who is not course staff open
  // their own course.
  if (actor.principal.via === 'api_key' && !hasCapability(actor.principal, COURSE_STAFF_CAPABILITY)) {
    throw new ApiError(
      403,
      'An API key needs the course-staff capability to open a classroom',
      undefined,
      'capability_missing',
    )
  }
  const rostered = teacherRoleOf(courseId, actor.actorId)
  const role: Role | null = rostered
    ? ROLE_OF_ROSTER[rostered]
    : actor.role === 'publisher'
      ? 'owner'
      : null
  if (role === null) {
    throw new ApiError(
      403,
      'Only the teachers of this course can open this',
      undefined,
      'not_staff',
    )
  }
  if (!can(role, power)) {
    throw new ApiError(403, 'Your role on this course does not allow this', undefined, 'role_power')
  }
  return { actor, role }
}

export function courseTitle(courseId: number): string {
  const row = getDb()
    .select({ title: courses.title })
    .from(courses)
    .where(eq(courses.id, courseId))
    .all()[0]
  return row?.title ?? `course-${courseId}`
}

export interface LearnerRow {
  userId: string
  enrolledAt: number | null
  /** Latest submission per assignment, graded or not. */
  latest: Map<number, SubmissionView>
  /** Released mark per assignment, as points, for submissions that have one. */
  marks: Map<number, number>
}

export interface CohortSnapshot {
  courseId: number
  assignments: AssignmentView[]
  learners: LearnerRow[]
}

/** Active learners with their latest submission and released mark for each published assignment. */
export function cohortSnapshot(courseId: number): CohortSnapshot {
  const assignments = listAssignments(courseId).filter((a) => a.state === 'published')
  const active = listCourseEnrolments(courseId).filter((e) => e.state === 'active')
  const learners = new Map<string, LearnerRow>(
    active.map((e) => [
      e.userId,
      { userId: e.userId, enrolledAt: e.enrolledAt, latest: new Map(), marks: new Map() },
    ]),
  )
  for (const assignment of assignments) {
    // Newest first, so the first row seen for a learner is their latest version.
    for (const sub of listAssignmentSubmissions(assignment.id)) {
      const learner = learners.get(sub.userId)
      if (!learner || sub.deletedAt !== null || learner.latest.has(assignment.id)) continue
      learner.latest.set(assignment.id, sub)
      const released = sub.graded ? markView(sub.id)?.mark?.released : undefined
      if (released !== undefined) learner.marks.set(assignment.id, released)
    }
  }
  return { courseId, assignments, learners: [...learners.values()] }
}
