/**
 * /api/curriculum/courses/:id
 * GET    → the course overview (syllabus with statuses + soft locks, projects,
 *          exam, certificate status).
 * DELETE → the guarded delete (LMS-183): refused with the reason named when the course has a
 *          certificate, a submission or an exam attempt, or another course requires it.
 */
import { getCourseOverview } from '@learning-hub/db/repos/learning'
import { ApiError, withRoute } from '@/lib/api'
import { notFound, routeId, type IdContext } from '../../_shared'
import { courseDeleteResponse } from '@/server/course-delete'
import { courseActor } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'
import { courseRoleOf, isCourseStaff } from '@/server/classroom'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  // #7784: the delete is a course question now, so the route needs no more than a session.
  capabilities: ['content.read'],
} as const

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  // `courseActor` is the member door (#5163). The capability is not course-scoped, so the course
  // named in the path decides whether the caller is on it before anything is read.
  const actor = await courseActor(req, 'content.read')
  const id = await routeId(ctx)
  if (id) courseRoleOf(actor, id)
  const overview = id ? getCourseOverview(writeScope(actor.principal), id, actor.actorId) : null
  return overview ? Response.json(overview) : notFound('course')
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const id = await routeId(ctx)
  if (!id) return notFound('course')
  // #7784: the delete asks the COURSE. `courses.staff` is held somewhere in the install, so gating
  // on it alone let any holder delete any course id in any workspace; the guard chain inside
  // `courseDeleteResponse` (certificates, submissions, attempts, dependents) never asked who the
  // caller is to this course either.
  const actor = await courseActor(req, 'content.read')
  requireCourseStanding(actor, id)
  if (!isCourseStaff(actor, id)) {
    throw new ApiError(403, 'Only course staff can do that', undefined, 'staff_only')
  }
  return courseDeleteResponse(req, id)
})
