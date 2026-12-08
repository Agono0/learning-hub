/**
 * GET /api/pages/:id/relations-view?workspaceId= - the typed relations this page sits in, read from
 * both sides (KNW-182). A type chosen on another page's link to this one reads here as its inverse,
 * a pair that disagrees carries a warning, and a prerequisite loop is flagged. Computed on read:
 * nothing is stored, so an edit on one side cannot leave a stale warning behind.
 */
import {
  listWorkspaceTypedRelations,
  pageTitlesIn,
} from '@learning-hub/db/repos/page-link-annotations'
import * as pageRelationEdgesRepo from '@learning-hub/db/repos/page-relation-edges'
import { mutualPairs, relationRows } from '@learning-hub/core/knowledge-graph/link-inverse'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = pageScope(req, 'content.read')
  const relations = listWorkspaceTypedRelations(workspaceId)
  const rows = relationRows(relations, id)
  const titles = pageTitlesIn(
    workspaceId,
    rows.map((row) => row.otherId),
  )
  return Response.json({
    rows: rows.map((row) => ({ ...row, otherTitle: titles.get(row.otherId) ?? null })),
    // KNW-531: the stored relation edges that touch this page, the reverse of a two-way pin included.
    edges: pageRelationEdgesRepo.listPageRelationEdges(workspaceId, id),
    mutualPairs: mutualPairs(relations.filter((r) => r.from === id || r.to === id)),
  })
})
