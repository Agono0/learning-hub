/**
 * Orphaned comment threads (spec PGS-311).
 *
 * GET  /api/comments/orphans?workspaceId=  — the threads whose anchored text an edit removed, with
 *   the page they live on and the view the panel shows: the quote and the two actions. An orphan is
 *   never removed on its own, so this list is what a reader works from.
 * POST /api/comments/orphans — { threadId, blockId, startOffset, endOffset } reanchors one to a
 *   range the reader picked, which clears the orphan mark and puts the thread back on the text.
 */
import { z } from 'zod'
import { orphanView } from '@learning-hub/core/comments/index'
import {
  findCommentThreadAnywhere,
  listOrphanedThreads,
  reanchorCommentThread,
} from '@learning-hub/db/repos/comments'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.comment', 'content.read'],
} as const

const bodySchema = z
  .object({
    threadId: z.string().min(1),
    blockId: z.string().min(1),
    startOffset: z.number().int().min(0),
    endOffset: z.number().int().min(0),
  })
  .strict()

function workspaceScope(req: Request): string {
  // Reading the review list is a read; re-anchoring a thread writes a comment anchor.
  const principal = requirePrincipal(req, {
    allowMember: true,
    capability: req.method === 'GET' ? 'content.read' : 'content.comment',
  })
  const id = new URL(req.url).searchParams.get('workspaceId')
  if (!id || !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(id))
    throw new ApiError(400, 'A valid workspaceId is required')
  requireWorkspaceMember(principal, id)
  return id
}

export const GET = withRoute(async (req: Request) => {
  // LH-AUTH: the review list belongs to the workspace the request is scoped to.
  const workspaceId = workspaceScope(req)
  const orphans = listOrphanedThreads({ workspaceId }).map((row) => ({
    threadId: row.id,
    pageId: row.pageId,
    pageTitle: row.pageTitle,
    blockId: row.blockId ?? null,
    view: orphanView({
      id: row.id,
      pageId: row.pageId,
      anchor: row.blockId
        ? {
            blockId: row.blockId,
            startOffset: row.startOffset ?? 0,
            endOffset: row.endOffset ?? 0,
            quote: row.quote ?? '',
          }
        : null,
      createdAt: row.createdAt,
      resolvedAt: row.resolvedAt,
      resolvedBy: row.resolvedBy,
      orphanedAt: row.orphanedAt,
      comments: [],
    }),
  }))
  return Response.json({ ok: true, orphans })
})

export const POST = withRoute(async (req: Request) => {
  // LH-AUTH: the caller is settled before the body is read, on both methods. A body parsed first
  // answers a refusal question with a 400 about the shape of an unauthenticated request.
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.comment' })
  const body = await readJson(req, bodySchema)
  const existing = findCommentThreadAnywhere(body.threadId)
  if (!existing) return Response.json({ ok: false, error: 'thread not found' }, { status: 404 })
  // A thread of another workspace is not this caller's to move, and the seat check answers for it.
  requireWorkspaceMember(principal, existing.workspaceId)
  if (body.endOffset <= body.startOffset) {
    return Response.json(
      { ok: false, error: 'Pick a range with at least one character.' },
      { status: 422 },
    )
  }
  const thread = reanchorCommentThread({
    id: body.threadId,
    workspaceId: existing.workspaceId,
    blockId: body.blockId,
    startOffset: body.startOffset,
    endOffset: body.endOffset,
  })
  if (!thread) return Response.json({ ok: false, error: 'thread not found' }, { status: 404 })
  return Response.json({ ok: true, thread })
})
