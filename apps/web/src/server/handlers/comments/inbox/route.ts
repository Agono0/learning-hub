/**
 * GET /api/comments/inbox?workspaceId=&filter=&offset= — the comment inbox (spec 09 COL-029):
 * the threads that need the reader, one filter page at a time, newest activity first, with the
 * per-filter tab counts and the unread total. `assigned` stays empty until COL-036 lands.
 */
import { z } from 'zod'
import { INBOX_FILTERS, inboxCounts } from '@learning-hub/core/comments/index'
import { listAllInboxEntries, listCommentInbox } from '@learning-hub/db/repos/comment-inbox'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    filter: z.enum(INBOX_FILTERS).optional(),
    offset: z.coerce.number().int().min(0).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  // LH-AUTH: a member's inbox is their own mentions and replies, not the local user's.
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const query = readQuery(req, querySchema)
  const viewerId = principal.actorId
  const inbox = listCommentInbox({
    workspaceId,
    viewerId,
    filter: query.filter,
    offset: query.offset,
  })
  const counts = inboxCounts(listAllInboxEntries(workspaceId, viewerId))
  return Response.json({
    ok: true,
    entries: inbox.entries.map((entry) => ({
      threadId: entry.facts.threadId,
      pageId: entry.facts.pageId,
      pageTitle: entry.pageTitle,
      preview: entry.preview,
      commentCount: entry.commentCount,
      resolved: entry.facts.resolvedAt !== null,
      lastActivityAt: entry.facts.lastActivityAt,
      memberships: entry.memberships,
      unread: entry.unread,
    })),
    hasMore: inbox.hasMore,
    nextOffset: inbox.nextOffset,
    total: inbox.total,
    unread: inbox.unread,
    counts,
  })
})
