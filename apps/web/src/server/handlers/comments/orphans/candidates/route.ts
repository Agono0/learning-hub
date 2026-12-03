/**
 * Where an orphaned thread's text could go back (spec PGS-311).
 *
 * GET /api/comments/orphans/candidates?workspaceId=&threadId= searches the page for the quote the
 * thread kept and offers the first three ranges that match, each with a short preview. Reanchoring
 * is a choice the reader makes from these, so the panel never has to guess a range from the old
 * offsets: the text moved, which is why the thread is an orphan in the first place.
 */
import { findReanchorCandidates } from '@learning-hub/core/comments/index'
import { getCommentThread, getStoredPage } from '@learning-hub/db'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const url = new URL(req.url)
  const workspaceId = url.searchParams.get('workspaceId')
  if (!workspaceId || !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(workspaceId))
    throw new ApiError(400, 'A valid workspaceId is required')
  requireWorkspaceMember(principal, workspaceId)
  const threadId = url.searchParams.get('threadId')
  if (!threadId) throw new ApiError(400, 'threadId is required')

  const thread = getCommentThread(threadId)
  // A thread of another workspace is not found, not forbidden: the id alone must not confirm it.
  if (!thread || thread.workspaceId !== workspaceId)
    return Response.json({ ok: false, error: 'thread not found' }, { status: 404 })
  if (!thread.orphanedAt)
    return Response.json({ ok: false, error: 'thread is not orphaned' }, { status: 409 })

  const { markdown, bodyError } = getStoredPage(thread.pageId, workspaceId)
  if (bodyError) return Response.json({ ok: false, error: bodyError }, { status: 409 })

  const candidates = findReanchorCandidates(markdown, thread.quote ?? '')
  return Response.json({ ok: true, quote: thread.quote ?? '', candidates })
})
