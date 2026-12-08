/**
 * POST /api/pages/[id]/suggestions/[suggestionId]/reject?workspaceId= — nothing is applied and the
 * block keeps its text; the mark goes away (PGS-315).
 */
import { decidePageSuggestion, listPageSuggestions } from '@learning-hub/db/repos/page-suggestions'
import { rejectSuggestion } from '@learning-hub/core/comments/suggestions'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { conflict, notFound, pageAction, pageScope } from '../../../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

type Context = { params: Promise<{ id: string; suggestionId: string }> }

export const POST = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const { id: pageId, suggestionId } = await ctx.params
  pageScope(req, 'content.edit')
  return pageAction(() => {
    const record = listPageSuggestions(pageId).find((row) => row.id === suggestionId)
    if (!record) notFound('Suggestion')
    const rejected = rejectSuggestion({
      suggestion: {
        id: record.id,
        pageId: record.pageId,
        blockId: record.blockId,
        kind: record.kind,
        payload: record.payload,
        createdBy: record.createdBy,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
        state: record.state,
        decidedBy: record.decidedBy,
        decidedAt: record.decidedAt,
        baseRevision: record.baseRevision,
      },
      actorId: principal.actorId,
      at: Date.now(),
      pageOwnerId: principal.actorId,
      allowOwnerSelfAccept: true,
    })
    if (!rejected.ok) conflict(rejected.key)
    const saved = decidePageSuggestion({
      id: suggestionId,
      actorId: principal.actorId,
      action: 'reject',
    })
    if (!saved) conflict('suggestions.decided')
    return Response.json({ suggestion: saved })
  })
})
