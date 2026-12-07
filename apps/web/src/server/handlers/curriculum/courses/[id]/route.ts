/**
 * /api/curriculum/courses/:id
 * GET    → the course overview (syllabus with statuses + soft locks, projects,
 *          exam, certificate status).
 * DELETE → the guarded delete (LMS-183): refused with the reason named when the course has a
 *          certificate, a submission or an exam attempt, or another course requires it.
 */
import { getCourseOverview } from '@learning-hub/db/repos/learning'
import { withRoute } from '@/lib/api'
import { notFound, routeId, type IdContext } from '../../_shared'
import { courseDeleteResponse } from '@/server/course-delete'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const { actorId } = requirePrincipal(req, { capability: 'content.read' })
  const id = await routeId(ctx)
  const overview = id ? getCourseOverview(id, actorId) : null
  return overview ? Response.json(overview) : notFound('course')
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'courses.staff' })
  const id = await routeId(ctx)
  return courseDeleteResponse(req, Number(id ?? Number.NaN))
})
