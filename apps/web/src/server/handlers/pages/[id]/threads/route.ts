/**
 * Inline comment threads (spec 04 PGS-310, PGS-311).
 *
 * POST /api/pages/[id]/threads?workspaceId= — create a thread anchored to a block range. The quote
 * is stored as written, capped at 200 characters, and offsets are code points so Arabic and emoji
 * keep their anchor.
 */
import { z } from 'zod'
import { createCommentThread } from '@learning-hub/db/repos/comments'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { newId, pageAction, pageScope, routeId, scopedPage, type IdContext } from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.comment',
} as const

const bodySchema = z
  .object({
    blockId: z.string().min(1),
    startOffset: z.number().int().min(0),
    endOffset: z.number().int().min(0),
    quote: z.string().max(200),
    threadId: z.string().min(1).optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  // LH-AUTH: the thread records the person who started it, which is the verified principal.
  const principal = requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.comment')
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    if (input.endOffset <= input.startOffset) {
      return Response.json({ error: 'Select text to comment on.' }, { status: 400 })
    }
    const thread = createCommentThread(
      {
        id: input.threadId ?? newId('t'),
        workspaceId,
        pageId,
        blockId: input.blockId,
        startOffset: input.startOffset,
        endOffset: input.endOffset,
        quote: input.quote,
        createdBy: principal.actorId,
      },
      {},
    )
    return Response.json({ thread }, { status: 201 })
  })
})
