/** GET /api/curriculum/courses — the course catalog with progress and "continue" links. */
import { listCourses } from '@learning-hub/db/repos/learning'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  const { actorId } = requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ courses: listCourses(actorId) })
})
