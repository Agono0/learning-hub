/**
 * Suggestion mode rows (spec 04 PGS-314, PGS-315).
 *
 * GET  /api/pages/[id]/suggestions?workspaceId=&state=open|accepted|rejected|stale
 * POST /api/pages/[id]/suggestions?workspaceId=  { blockId, kind, startOffset, endOffset, text,
 *   baseRevision }  A proposal is stored, not applied: accepting it is the page owner's move.
 */
import { z } from 'zod'
import { createPageSuggestion, listPageSuggestions } from '@learning-hub/db/repos/page-suggestions'
import { pendingSuggestionCount } from '@learning-hub/core/collaboration/suggesting'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { newId, pageAction, pageScope, routeId, scopedPage, type IdContext } from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.comment',
} as const

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    state: z.enum(['open', 'accepted', 'rejected', 'stale']).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  // LH-AUTH: a member lists suggestions with their page role; the write below is the one that
  // records who made it.
  requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.comment')
  const query = readQuery(req, querySchema)
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    return Response.json({
      suggestions: listPageSuggestions(pageId, query.state ? { states: [query.state] } : {}),
      // The header count: proposals nobody has answered yet.
      pendingCount: pendingSuggestionCount(
        listPageSuggestions(pageId, { states: ['open', 'stale'] }),
      ),
    })
  })
})

const bodySchema = z
  .object({
    blockId: z.string().min(1).max(64),
    kind: z.enum(['insert', 'delete', 'replace']),
    startOffset: z.number().int().min(0),
    endOffset: z.number().int().min(0),
    text: z.string().max(10000),
    /** A replace needs the text that goes in the struck range's place. */
    replacement: z.string().max(10000).optional(),
    baseRevision: z.number().int().min(0).default(0),
  })
  .strict()
  .refine((body) => body.kind !== 'replace' || body.replacement !== undefined, {
    path: ['replacement'],
    message: 'A replace proposal needs its replacement text',
  })

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.comment')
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
        ...(input.replacement === undefined ? {} : { replacement: input.replacement }),
      },
      createdBy: principal.actorId,
      baseRevision: input.baseRevision,
    })
    return Response.json({ suggestion }, { status: 201 })
  })
})
