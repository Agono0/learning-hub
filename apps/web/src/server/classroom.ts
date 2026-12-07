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
import { listCourseEnrolments } from '@learning-hub/db/repos/enrollments'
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
  // Below a roster row the caller acts as the owner of every course, because the staff capability
  // is what lets anyone manage a course at all. That branch used to be unreachable by a member:
  // `courseActor` passed no `allowMember`, so no non-owner session ever arrived here. It admits a
  // member session now (#5163), so the capability has to carry the branch it was always meant to.
  // A member without `courses.staff` who is not on this course's roster is refused here; mapping
  // them to `owner` would hand a learner the gradebook. A key was already held to the same
  // capability by `requireKeyHolds` above.
  if (!rostered && !hasCapability(actor.principal, COURSE_STAFF_CAPABILITY)) {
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
