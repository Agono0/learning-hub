/**
 * Suggestion mode rows (spec 04 PGS-314, PGS-315).
 *
 * GET  /api/pages/[id]/suggestions?workspaceId=&state=open|accepted|rejected|stale
 * POST /api/pages/[id]/suggestions?workspaceId=  { blockId, kind, startOffset, endOffset, text,
 *   baseRevision }  A proposal is stored, not applied: accepting it is the page owner's move.
 */
import { z } from 'zod'
import { createPageSuggestion, listPageSuggestions } from '@learning-hub/db'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  LOCAL_ACTOR_ID,
  newId,
  pageAction,
  pageScope,
  routeId,
  scopedPage,
  type IdContext,
} from '../../_collab'

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    state: z.enum(['open', 'accepted', 'rejected', 'stale']).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req)
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req)
  const query = readQuery(req, querySchema)
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    return Response.json({
      suggestions: listPageSuggestions(pageId, query.state ? { states: [query.state] } : {}),
    })
  })
})

const bodySchema = z
  .object({
    blockId: z.string().min(1).max(64),
    kind: z.enum(['insert', 'delete']),
    startOffset: z.number().int().min(0),
    endOffset: z.number().int().min(0),
    text: z.string().max(10000),
    baseRevision: z.number().int().min(0).default(0),
  })
  .strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req)
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req)
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    const suggestion = createPageSuggestion({
      id: newId('sug'),
      workspaceId,
      pageId,
      blockId: input.blockId,
      kind: input.kind,
      payload: {
        startOffset: input.startOffset,
        endOffset: input.endOffset,
        text: input.text,
      },
      createdBy: LOCAL_ACTOR_ID,
      baseRevision: input.baseRevision,
    })
    return Response.json({ suggestion }, { status: 201 })
  })
})
