/**
 * Who is reading or writing a course discussion (spec 20.9, LMS-100 rule 3 and LMS-103 rule 5).
 *
 * Every discussion route asks this one function, so the enrollment check and the teacher check have
 * one home instead of one per route. The actor is the verified principal, never a field in the
 * request: `courseActor` builds it from the session, and this file only adds the two facts the
 * discussion needs, both read from the database for THIS course:
 *
 *   enrolled  an active enrolment row on this course (LMS-083). A learner who left, or who only
 *             asked to join, is not enrolled and does not read the discussion.
 *   teacher   a live row on this course's roster (LMS-056). A course with no roster rows at all
 *             predates the roster, so the holder of the course staff capability stands as its
 *             teacher there; on any other course that capability alone is not enough, which is what
 *             makes "a teacher cannot remove an item in a course they do not teach" true.
 *
 * `viewer` is the rule module's own shape, so `view()`, `ask()` and the rest decide anonymity and
 * access with the facts the server verified rather than with anything the client sent.
 */
import { isCourseStaffOn } from '@learning-hub/db/repos/course-staff-grants'
import { listTeachingRoster, teacherRoleOf } from '@learning-hub/db/repos/course-teachers'
import { enrolmentOf } from '@learning-hub/db/repos/enrollments'
import type { Viewer } from '@learning-hub/core/discussion'
import { courseActor, type CourseActor } from './curriculum-identity'

export interface DiscussionViewer {
  actor: CourseActor
  actorId: string
  /** Holds the course staff capability. Not the same thing as teaching this course. */
  staff: boolean
  /** Teaches this course: a live roster row, or the capability on a course with no roster. */
  teacher: boolean
  /** An active enrolment on this course. */
  enrolled: boolean
  /** The rule module's viewer, decided from the two facts above. */
  viewer: Viewer
  /** The courses this actor teaches, for the rule module's own removal check. */
  teacherCourseIds: string[]
}

export async function discussionViewer(req: Request, courseId: number): Promise<DiscussionViewer> {
  const actor = await courseActor(req, 'content.read')
  const staff = actor.role === 'publisher'
  const roster = listTeachingRoster(courseId)
  // #7580: a staff grant on this course is a seat on this course, so it stands as its teacher the
  // way a roster row does. The capability alone still only counts on a roster-less course, which is
  // what the paragraph above says and what the removal rule depends on.
  const teachesThisCourse =
    teacherRoleOf(courseId, actor.actorId) !== null ||
    isCourseStaffOn(courseId, actor.actorId) ||
    (roster.length === 0 && staff)
  const enrolled = enrolmentOf(courseId, actor.actorId)?.state === 'active'
  return {
    actor,
    actorId: actor.actorId,
    staff,
    teacher: teachesThisCourse,
    enrolled,
    viewer: teachesThisCourse ? { kind: 'teacher' } : { kind: 'learner', enrolled },
    teacherCourseIds: teachesThisCourse ? [String(courseId)] : [],
  }
}

/** Everyone who is in the course reads and writes: an enrolled learner or one of its teachers. */
export function inCourse(viewer: DiscussionViewer): boolean {
  return viewer.enrolled || viewer.teacher
}
