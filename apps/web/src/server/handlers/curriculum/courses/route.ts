/** GET /api/curriculum/courses — the course catalog with progress and "continue" links. */
import { listCourses } from '@learning-hub/db/repos/learning'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  // `allowMember` is the member door (#5163): without it a member session is refused as an
  // owner-only route before `content.read` is read. This request names no course - it lists every
  // course with the caller's own progress, keyed on the actor id - so there is no course role to
  // resolve, and the door is the whole change.
  const principal = requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const { actorId } = principal
  return Response.json({ courses: listCourses(writeScope(principal), actorId) })
})
