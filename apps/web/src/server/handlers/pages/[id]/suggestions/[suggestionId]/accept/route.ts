/**
 * POST /api/pages/[id]/suggestions/[suggestionId]/accept?workspaceId=  { blockText }
 *   Accepting applies the change to the block and writes the page. The client sends the block text
 *   it shows; when the page no longer contains it the suggestion is marked stale instead of being
 *   applied to the wrong place (PGS-315).
 */
import { z } from 'zod'
import {
  decidePageSuggestion,
  listPageSuggestions,
  markPageSuggestionsStale,
  updateStoredPage,
} from '@learning-hub/db'
import { acceptSuggestion, type Suggestion } from '@learning-hub/core/comments/suggestions'
import { readJson, withRoute } from '@/lib/api'
import {
  LOCAL_ACTOR_ID,
  conflict,
  notFound,
  pageAction,
  pageScope,
  scopedPage,
} from '../../../../_collab'

type Context = { params: Promise<{ id: string; suggestionId: string }> }

const bodySchema = z.object({ blockText: z.string().max(200000) }).strict()

export const POST = withRoute(async (req: Request, ctx: Context) => {
  const { id: pageId, suggestionId } = await ctx.params
  const workspaceId = pageScope(req)
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    const record = listPageSuggestions(pageId).find((row) => row.id === suggestionId)
    if (!record) notFound('Suggestion')
    const suggestion: Suggestion = {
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
    }
    const page = scopedPage(pageId, workspaceId)
    const accepted = acceptSuggestion({
      suggestion,
      blockText: input.blockText,
      actorId: LOCAL_ACTOR_ID,
      at: Date.now(),
      pageOwnerId: LOCAL_ACTOR_ID,
      allowOwnerSelfAccept: true,
    })
    if (!accepted.ok) conflict(accepted.key)
    if (!page.markdown.includes(input.blockText)) {
      markPageSuggestionsStale([suggestionId])
      conflict('suggestions.stale')
    }
    const saved = decidePageSuggestion({
      id: suggestionId,
      actorId: LOCAL_ACTOR_ID,
      action: 'accept',
    })
    if (!saved) conflict('suggestions.decided')
    updateStoredPage(pageId, workspaceId, {
      markdown: page.markdown.replace(input.blockText, accepted.blockText),
    })
    return Response.json({ suggestion: saved, blockText: accepted.blockText })
  })
})
