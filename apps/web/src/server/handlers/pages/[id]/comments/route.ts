/**
 * Page comments (spec 04 PGS-310 to PGS-315).
 *
 * GET  /api/pages/[id]/comments?scope=footer|inline|all&filter=open|resolved|mine|mentions
 *   The footer discussion oldest first with its replies, the inline threads, and the comment
 *   count for the header badge (the client caps the display at 99+).
 *
 * POST /api/pages/[id]/comments
 *   { body, threadId?, replyToId?, mentions?[] } — a comment on an existing thread, or a footer
 *   comment when no thread id is given. A reply to a resolved thread reopens it.
 */
import { z } from 'zod'
import {
  addThreadComment,
  countPageComments,
  ensureFooterThread,
  listCommentThreads,
  listMentionedThreadIds,
  listPageDiscussion,
  listThreadComments,
} from '@learning-hub/db'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { LOCAL_ACTOR_ID, notFound, routeId, type IdContext } from '../../_collab'

const querySchema = z.object({
  scope: z.enum(['footer', 'inline', 'all']).default('all'),
  filter: z.enum(['open', 'resolved', 'mine', 'mentions']).optional(),
})

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const query = readQuery(req, querySchema)
  const threads =
    query.scope === 'footer'
      ? []
      : listCommentThreads(
          {
            pageId,
            scope: 'inline',
            filter: query.filter,
            viewerId: LOCAL_ACTOR_ID,
            mentionedThreadIds: listMentionedThreadIds(LOCAL_ACTOR_ID, pageId),
          },
          {},
        )
  const discussion =
    query.scope === 'inline'
      ? []
      : listPageDiscussion(pageId, {}).map((comment) => ({
          id: comment.id,
          body: comment.body,
          authorId: comment.authorId,
          createdAt: comment.createdAt,
          editedAt: comment.editedAt,
          deletedAt: comment.deletedAt,
          replyToId: comment.replyToId,
        }))
  return Response.json({
    count: countPageComments(pageId),
    discussion,
    threads: threads.map((thread) => ({ ...thread, comments: listThreadComments(thread.id, {}) })),
  })
})

const bodySchema = z.object({
  body: z.string().min(1).max(4000),
  threadId: z.string().min(1).optional(),
  replyToId: z.string().min(1).optional(),
  mentions: z.array(z.string().min(1)).max(20).optional(),
  workspaceId: z.string().min(1).default('local'),
  commentId: z.string().min(1).optional(),
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const input = await readJson(req, bodySchema)
  let threadId = input.threadId
  if (!threadId) {
    threadId = ensureFooterThread(
      {
        id: `footer-${pageId}`,
        workspaceId: input.workspaceId,
        pageId,
        createdBy: LOCAL_ACTOR_ID,
      },
      {},
    ).id
  } else {
    const known = listCommentThreads({ pageId, scope: 'inline' }, {}).some(
      (thread) => thread.id === threadId,
    )
    if (!known) notFound('Thread')
  }
  const added = addThreadComment(
    {
      id: input.commentId ?? `c-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      threadId,
      body: input.body,
      authorId: LOCAL_ACTOR_ID,
      replyToId: input.replyToId ?? null,
      mentionedUserIds: input.mentions,
    },
    {},
  )
  return Response.json({ comment: added.comment, thread: added.thread }, { status: 201 })
})
