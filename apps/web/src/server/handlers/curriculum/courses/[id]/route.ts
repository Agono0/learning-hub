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
import { courseActor } from '@/server/curriculum-identity'
import { courseRoleOf } from '@/server/classroom'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'courses.staff'],
} as const

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  // `courseActor` is the member door (#5163). The capability is not course-scoped, so the course
  // named in the path decides whether the caller is on it before anything is read.
  const actor = await courseActor(req, 'content.read')
  const id = await routeId(ctx)
  if (id) courseRoleOf(actor, id)
  const overview = id ? getCourseOverview(writeScope(actor), id, actor.actorId) : null
  return overview ? Response.json(overview) : notFound('course')
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'courses.staff' })
  const id = await routeId(ctx)
  return courseDeleteResponse(req, Number(id ?? Number.NaN))
})
