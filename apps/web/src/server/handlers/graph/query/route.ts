/**
 * Graph filter query (spec 05.22 KNW-360; route named in the spec).
 *
 * POST /api/graph/query?workspaceId=  { filter, groups?, showEdgesToHidden? }
 *
 * Evaluates a filter (and optional group rules) over the workspace's live
 * pages. This is the server side of rule 8: over 2000 nodes the client posts
 * here instead of computing locally. The answer lists matching node ids, the
 * edges that survive the both-ends rule (plus stubs when asked), and the
 * group legend with counts. Facts come from the stored pages and the tag
 * index, never from the request body. An invalid filter is a 400 listing
 * every problem (KNW-602 rule 8).
 */
import { z } from 'zod'
import { storedGraphNodeFacts } from '@learning-hub/db/repos/graph-facts'
import { storedLinkGraph } from '@learning-hub/db/repos/page-graph'
import {
  applyFilter,
  assignGroups,
  filterEdges,
  validateFilter,
  validateGroups,
} from '@learning-hub/core/knowledge-graph/filter'
import { readJson, withRoute } from '@/lib/api'
import { pageScope } from '../_shared'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const bodySchema = z
  .object({
    filter: z.unknown(),
    groups: z.unknown().optional(),
    showEdgesToHidden: z.boolean().optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.edit')
  const body = await readJson(req, bodySchema)
  const filter = validateFilter(body.filter)
  if (!filter.ok) {
    return Response.json({ error: 'Invalid filter', problems: filter.errors }, { status: 400 })
  }
  const groups = validateGroups(body.groups ?? [])
  if (!groups.ok) {
    return Response.json({ error: 'Invalid groups', problems: groups.errors }, { status: 400 })
  }
  const now = Date.now()
  const facts = storedGraphNodeFacts(workspaceId)
  const matched = applyFilter(facts, filter.filter, now)
  const graph = storedLinkGraph(workspaceId)
  const { edges, stubs } = filterEdges(graph.edges, matched, body.showEdgesToHidden === true)
  const grouping = assignGroups(facts, groups.groups, now)
  return Response.json({
    workspaceId,
    matched: [...matched],
    total: facts.length,
    edges,
    stubs,
    groups: grouping.legend,
    unmatched: grouping.unmatched,
    empty: matched.size === 0,
  })
})
