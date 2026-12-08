/**
 * The teacher's side of one course, read from the tables the learner routes already write
 * (LMS-050 to LMS-056). Everything here is derived: nothing is stored by this file.
 *
 * Who may look: a person on the course's teaching roster (owner, co-teacher, assistant), or course
 * staff with no roster row, who act as the owner because the staff capability is what lets them
 * manage the course at all. The power a route asks for is decided by `can` in
 * `@learning-hub/core/teaching/roles`, so the roster screen and these routes cannot disagree.
 */
import { eq } from 'drizzle-orm'
import { getDb } from '@learning-hub/db/client'
import { listAssignments, type AssignmentView } from '@learning-hub/db/repos/assignments'
import { teacherRoleOf } from '@learning-hub/db/repos/course-teachers'
import { isCourseStaffOn } from '@learning-hub/db/repos/course-staff-grants'
import { enrolmentOf, listCourseEnrolments } from '@learning-hub/db/repos/enrollments'
import { markView } from '@learning-hub/db/repos/marks'
import { listAssignmentSubmissions, type SubmissionView } from '@learning-hub/db/repos/submissions'
import { courses } from '@learning-hub/db/schema/04-curriculum'
import { can, type Power, type Role } from '@learning-hub/core/teaching/roles'
import { hasCapability } from '@learning-hub/core/auth/index'
import { requireKeyHolds } from '@/lib/auth'
import { ApiError } from '@/lib/api'
import {
  COURSE_STAFF_CAPABILITY,
  courseActor,
  type CourseActor,
} from '@/server/curriculum-identity'

const ROLE_OF_ROSTER = {
  owner: 'owner',
  co_teacher: 'co-teacher',
  assistant: 'assistant',
} as const satisfies Record<string, Role>

/**
 * Settle who is asking before any request parameter is read. A route that parses first answers an
 * anonymous caller with a 400 about a parameter it has no business learning the shape of; the
 * refusal has to be an authorization decision, not a validation one. The classroom routes say so
 * with `courseActor(req, 'content.read')` at the top of the handler (#2848: one gate, not an alias
 * per route family).
 */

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
  const actor = await courseActor(req, 'content.read')
  // A roster row decides a person's role; a key is not a person on the roster, and a key minted by
  // a rostered teacher would otherwise inherit that role without holding the staff capability.
  requireKeyHolds(actor.principal, COURSE_STAFF_CAPABILITY)
  const rostered = teacherRoleOf(courseId, actor.actorId)
  // #7580: a staff seat names the courses it covers, so the question here is whether this account
  // holds a live grant on THIS course - not whether it holds `courses.staff` somewhere. Before the
  // grant table, the capability answered for every course in the install, which is how a member
  // whose seat carried it could reach another course's gradebook.
  const staffed = isCourseStaffOn(courseId, actor.actorId)
  if (!rostered && !staffed) {
    throw new ApiError(
      403,
      "You are not on this course's teaching roster",
      undefined,
      'not_on_roster',
    )
  }
  const role: Role = rostered ? ROLE_OF_ROSTER[rostered] : 'owner'
  if (!can(role, power)) {
    throw new ApiError(403, 'Your role on this course does not allow this', undefined, 'role_power')
  }
  return { actor, role }
}

/** The two roles a course's own content is read or written by, once the caller is on the course. */
type CourseMemberRole = 'teacher' | 'learner'

/**
 * Is this actor staff of THIS course - the install owner, a teacher on its roster, or an account
 * holding a live staff grant on it (#7580)?
 *
 * The boolean twin of {@link courseRoleOf}'s teacher answer, for a route that wants to keep its own
 * refusal code instead of the course's `not_on_course`. `actor.role === 'publisher'` was the old
 * question and it was the wrong one: it asked whether the capability was held anywhere, not whether
 * this person holds this course.
 */
export function isCourseStaff(
  actor: Pick<CourseActor, 'principal' | 'actorId'>,
  courseId: number,
): boolean {
  if (actor.principal.isOwner) return true
  if (teacherRoleOf(courseId, actor.actorId) !== null) return true
  return isCourseStaffOn(courseId, actor.actorId)
}

/**
 * Does this actor hold the course-staff capability anywhere in the install?
 *
 * Only for an action that names no course at all - a recertification run that covers every course,
 * deciding a review that carries a review id and no course. Where a course is named, ask
 * {@link isCourseStaff} with it; a capability that answers for every course is the bug #7580 is
 * about, not a shortcut.
 */
export function isCourseStaffForAnyCourse(actor: Pick<CourseActor, 'principal'>): boolean {
  return actor.principal.isOwner || hasCapability(actor.principal, COURSE_STAFF_CAPABILITY)
}

/**
 * The caller's role on one course, resolved from the course rather than from a capability.
 *
 * `courseActor` proves the caller holds the capability somewhere, and capabilities such as
 * `study.state` and `content.read` are not workspace-scoped: one says what a person may do, never
 * which course they may do it on. So a route that opens a member door and stops at the capability
 * has not scoped anything to the course. This is the missing half. A roster row on the course makes
 * the caller a teacher, and so does a live staff grant on it (`course_staff_grants`, #7684) - the
 * capability alone does not, because since #7580 a staff seat names the courses it covers rather
 * than answering for every course in the install. An active enrolment makes them a learner. Anyone
 * else is refused here, by code, so the answer is the course's and not the caller's to claim.
 */
export function courseRoleOf(
  actor: Pick<CourseActor, 'principal' | 'actorId'>,
  courseId: number,
): CourseMemberRole {
  const rostered = teacherRoleOf(courseId, actor.actorId)
  // #7580: the staff seat names the courses it covers. The capability alone used to answer here,
  // which made every holder a teacher of every course in the install.
  if (rostered || isCourseStaffOn(courseId, actor.actorId)) return 'teacher'
  if (enrolmentOf(courseId, actor.actorId)?.state === 'active') return 'learner'
  throw new ApiError(403, 'You are not on this course', undefined, 'not_on_course')
}

/**
 * The course role for a WRITE, where the course decides and a capability does not.
 *
 * A read that is too wide leaks; a write that is too wide corrupts. A write resolves the role from
 * the course itself - a roster row, a live staff grant on it, an active enrolment - plus the install
 * owner, and never from the capability on its own.
 *
 * This used to differ from `courseRoleOf` for a reason that no longer holds: before #7684 the
 * capability answered for every course in the install, so a write could not have used
 * `courseRoleOf`. Now that a staff seat names its courses, the two differ only in the owner arm,
 * which `courseRoleOf` does not have. Whether a write should keep that arm is a decision about who
 * may write to a course they are not on, not a cleanup, so it is unchanged here.
 */
export function courseRoleForWrite(
  actor: Pick<CourseActor, 'principal' | 'actorId'>,
  courseId: number,
): CourseMemberRole {
  if (
    teacherRoleOf(courseId, actor.actorId) ||
    isCourseStaffOn(courseId, actor.actorId) ||
    actor.principal.isOwner
  )
    return 'teacher'
  if (enrolmentOf(courseId, actor.actorId)?.state === 'active') return 'learner'
  throw new ApiError(403, 'You are not on this course', undefined, 'not_on_course')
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
