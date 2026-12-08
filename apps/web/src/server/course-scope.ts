/**
 * The course a curriculum request names, and the caller's standing on it.
 *
 * `courseActor` settles who is calling and what they may do somewhere; it does not bind a course to
 * the caller (see the comment on it in `curriculum-identity.ts`). A capability says what a person
 * may do, never which course they may do it on, so a route that takes a course id out of a body or a
 * query string and hands it to a repo has scoped nothing. The discussion family already answers this
 * with `discussionViewer` + `inCourse`, and `pace` and `glossary` with `courseRoleOf`; this is the
 * same rule for the rest of the family, in one place.
 *
 * Two refusals, in this order:
 *
 * - the course belongs to a named workspace that is not the caller's: 403 `course_not_in_workspace`.
 *   Install content carries a null workspace and belongs to every workspace on the install, which is
 *   the rule #6433 settled for the course slug and the track order. Every curriculum row is null
 *   until the contract step of #7074, so this branch changes nothing today and is already in place
 *   for the day the column fills.
 * - the caller is not on the course: 403 `not_on_course`, from `courseRoleOf`, which admits a roster
 *   row, a live staff grant on that course (`course_staff_grants`, #7684) and an active enrolment.
 *   The install-wide capability is not enough on its own: it says what a person may do, not which
 *   course they may do it on. A member with no standing in the course is refused here rather than
 *   at the repo.
 *
 * A course id that names no row falls through to the route's own `not_found`/`unknown_course`
 * answer: this guard decides who may act on a course, not whether the course exists.
 */
import { courseWorkspaceId } from '@learning-hub/db/repos/curriculum'
import { installScopeValueMatches } from '@learning-hub/db/repos/install-scope'
import { ApiError } from '@/lib/api'
import { courseRoleOf } from '@/server/classroom'
import type { CourseActor } from '@/server/curriculum-identity'
import { sourcesWorkspace } from '@/server/handlers/reading/_workspace'

export function requireCourseStanding(
  actor: Pick<CourseActor, 'principal' | 'actorId'>,
  courseId: number,
): void {
  const owner = courseWorkspaceId(courseId)
  if (owner !== null && !installScopeValueMatches(sourcesWorkspace(actor.principal), owner)) {
    throw new ApiError(
      403,
      'That course is not in this workspace',
      undefined,
      'course_not_in_workspace',
    )
  }
  courseRoleOf(actor, courseId)
}
