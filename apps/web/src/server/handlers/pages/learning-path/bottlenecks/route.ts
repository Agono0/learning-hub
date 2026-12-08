/**
 * Curriculum bottlenecks (spec 05 KNW-204).
 *
 * GET /api/pages/learning-path/bottlenecks?workspaceId=&threshold=
 *   Concepts that block more downstream concepts than the threshold, ranked by how many they
 *   block, with the prerequisite split and the chain depth. Cycles are named and left out of the
 *   counts. The threshold comes from the core default unless the caller sets one.
 */
import { z } from 'zod'
import { diagnoseBottlenecks } from '@learning-hub/core/pages/learning-path'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../_collab'
import { pageConcepts } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const querySchema = z
  .object({ workspaceId: z.string().optional(), threshold: z.coerce.number().int().optional() })
  .strict()

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const { threshold } = readQuery(req, querySchema)
  const { concepts, edges } = pageConcepts(workspaceId)
  const report = diagnoseBottlenecks({ concepts, prereqEdges: edges, threshold })
  return Response.json({ report, pages: concepts.length, edges: edges.length })
})
