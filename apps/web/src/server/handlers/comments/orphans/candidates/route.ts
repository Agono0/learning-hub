/**
 * Where an orphaned thread's text could go back (spec PGS-311).
 *
 * GET /api/comments/orphans/candidates?workspaceId=&threadId= searches the page's blocks for the
 * quote the thread kept and offers the first three ranges that match, each with its block id and a
 * short preview. Block by block, not over the page's whole text: the reanchor route takes a block
 * and offsets into it, so a range with no block is a candidate nobody can pick.
 */
import { findReanchorCandidatesInBlocks } from '@learning-hub/core/comments/index'
import { getCommentThread } from '@learning-hub/db/repos/comments'
import { storedPageBlockTexts } from '@learning-hub/db/repos/pages'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.read' })
  const url = new URL(req.url)
  const workspaceId = url.searchParams.get('workspaceId')
  if (!workspaceId || !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(workspaceId))
    throw new ApiError(400, 'A valid workspaceId is required')
  requireWorkspaceMember(principal, workspaceId)
  const threadId = url.searchParams.get('threadId')
  if (!threadId) throw new ApiError(400, 'threadId is required')

  // Scoped read: a thread of another workspace is not found, not forbidden, and the id alone must
  // not confirm it.
  const thread = getCommentThread({ id: threadId, workspaceId })
  if (!thread) return Response.json({ ok: false, error: 'thread not found' }, { status: 404 })
  if (!thread.orphanedAt)
    return Response.json({ ok: false, error: 'thread is not orphaned' }, { status: 409 })

  const candidates = findReanchorCandidatesInBlocks(
    storedPageBlockTexts(thread.pageId, workspaceId),
    thread.quote ?? '',
  )
  return Response.json({ ok: true, quote: thread.quote ?? '', candidates })
})
