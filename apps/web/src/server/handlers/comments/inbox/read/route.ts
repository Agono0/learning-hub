/**
 * POST /api/comments/inbox/read?workspaceId= — mark inbox threads read (spec 09 COL-029):
 * `{ threadIds: [...] }` for the entries the reader opened, `{ all: true }` for "clear the
 * inbox", which marks everything read and deletes nothing. A thread id outside the caller's
 * workspace answers 404 rather than leaking that it exists.
 */
import { z } from 'zod'
import { and, eq, inArray, isNull } from 'drizzle-orm'
import { getDb } from '@learning-hub/db/client'
import { markCommentInboxRead, markCommentThreadsRead } from '@learning-hub/db/repos/comment-inbox'
import { commentThreads } from '@learning-hub/db/schema/29-vault-attachments-canvases-and-import-runs-p'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { notFound, pageScope } from '../../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const bodySchema = z
  .object({
    threadIds: z.array(z.string().min(1)).max(200).optional(),
    all: z.literal(true).optional(),
  })
  .strict()
  .refine((body) => body.all === true || (body.threadIds?.length ?? 0) > 0, {
    message: 'threadIds or all is required',
  })

export const POST = withRoute(async (req: Request) => {
  // LH-AUTH: marking read is per person; the person is the principal.
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const body = await readJson(req, bodySchema)
  if (body.all === true) {
    const marked = markCommentInboxRead(principal.actorId, workspaceId)
    return Response.json({ ok: true, marked })
  }
  const threadIds = body.threadIds ?? []
  const known = getDb()
    .select({ id: commentThreads.id })
    .from(commentThreads)
    .where(
      and(
        inArray(commentThreads.id, threadIds),
        eq(commentThreads.workspaceId, workspaceId),
        isNull(commentThreads.deletedAt),
      ),
    )
    .all()
  if (known.length !== new Set(threadIds).size) notFound('Thread')
  const marked = markCommentThreadsRead(principal.actorId, threadIds)
  return Response.json({ ok: true, marked })
})
