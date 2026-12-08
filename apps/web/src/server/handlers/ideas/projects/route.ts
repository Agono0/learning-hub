/**
 * /api/ideas/projects — the projects promoted from ideas (IDE-121).
 *
 * `GET` lists them newest first, each with the idea it grew from (null when that idea was
 * deleted). Promotion used to write a `projects` row that nothing could read back, so the unified
 * search hit for a project had nowhere to land. Owner session required.
 */
import { z } from 'zod'
import { listPromotedProjects } from '@learning-hub/db/repos/ideas'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({ limit: z.coerce.number().int().min(1).max(200).optional() })

export const GET = withRoute(async (req: Request) => {
  // The list is the caller's own projects: the route used to authorize and then throw the principal
  // away, so every workspace's promoted projects came back.
  const workspaceId = writeScope(requirePrincipal(req, { capability: 'content.read' })).workspaceId
  const q = readQuery(req, querySchema)
  return Response.json({
    projects: listPromotedProjects({ workspaceId }, { limit: q.limit ?? 100 }),
  })
})
