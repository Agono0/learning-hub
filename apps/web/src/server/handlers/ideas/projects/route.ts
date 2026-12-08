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

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({ limit: z.coerce.number().int().min(1).max(200).optional() })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  return Response.json({ projects: listPromotedProjects({ limit: q.limit ?? 100 }) })
})
