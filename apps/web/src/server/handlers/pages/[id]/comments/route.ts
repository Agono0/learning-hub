/**
 * Page comments (spec 04 PGS-310 to PGS-315).
 *
 * GET  /api/pages/[id]/comments?workspaceId=&scope=footer|inline|all&filter=open|resolved|mine|mentions
 *   The footer discussion oldest first with its replies, the inline threads, and the comment
 *   count for the header badge (the client caps the display at 99+).
 *
 * POST /api/pages/[id]/comments?workspaceId=
 *   { body, threadId?, replyToId?, mentions?[] } — a comment on an existing thread, or a footer
 *   comment when no thread id is given. A reply to a resolved thread reopens it.
 */
import { isNull } from 'drizzle-orm'
import { z } from 'zod'
import { aggregateReactions } from '@learning-hub/core/comments/index'
import { db } from '@learning-hub/db/client'
import { listCommentReactions } from '@learning-hub/db/repos/comment-moderation'
import {
  addThreadComment,
  countPageComments,
  ensureFooterThread,
  listCommentThreads,
  listMentionedThreadIds,
  listPageDiscussion,
  listThreadComments,
} from '@learning-hub/db/repos/comments'
import { workspaceMembers } from '@learning-hub/db/schema/26-workspace-tenancy-and-admin-bundle-9-slice-9'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  newId,
  notFound,
  pageAction,
  pageScope,
  routeId,
  scopedPage,
  type IdContext,
} from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.comment', 'content.read'],
} as const

/**
 * The names behind the comment authors. A comment stores the actor id, so a panel that prints the id
 * shows a reader "u2" where a person's name belongs. Active members only, never a removed row; an
 * unknown actor keeps its id.
 */
function commenterNames(): Map<string, string> {
  const rows = db
    .select({ actorId: workspaceMembers.actorId, displayName: workspaceMembers.displayName })
    .from(workspaceMembers)
    .where(isNull(workspaceMembers.removedAt))
    .all()
  const nameOf = new Map<string, string>()
  for (const row of rows) if (row.actorId) nameOf.set(row.actorId, row.displayName)
  return nameOf
}

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    scope: z.enum(['footer', 'inline', 'all']).default('all'),
    filter: z.enum(['open', 'resolved', 'mine', 'mentions']).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  // LH-AUTH: a commenter reads the discussion; pageScope's seat and page role decide, and the
  // viewer id is the principal so "mine" and the reaction state belong to whoever asked.
  const principal = requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.read')
  const query = readQuery(req, querySchema)
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    const threads =
      query.scope === 'footer'
        ? []
        : listCommentThreads(
            {
              pageId,
              scope: 'inline',
              filter: query.filter,
              viewerId: principal.actorId,
              mentionedThreadIds: listMentionedThreadIds(principal.actorId, pageId),
            },
            {},
          )
    const nameOf = commenterNames()
    const discussion =
      query.scope === 'inline'
        ? []
        : listPageDiscussion(pageId, {}).map((comment) => ({
            id: comment.id,
            body: comment.body,
            authorId: comment.authorId,
            authorName: nameOf.get(comment.authorId) ?? null,
            createdAt: comment.createdAt,
            editedAt: comment.editedAt,
            deletedAt: comment.deletedAt,
            replyToId: comment.replyToId,
          }))
    const reactionRows = listCommentReactions(
      threads.flatMap((thread) => listThreadComments(thread.id, {}).map((comment) => comment.id)),
    )
    return Response.json({
      count: countPageComments(pageId),
      discussion,
      threads: threads.map((thread) => ({
        ...thread,
        comments: listThreadComments(thread.id, {}).map((comment) => ({
          ...comment,
          authorName: nameOf.get(comment.authorId) ?? null,
          reactions: aggregateReactions({
            rows: reactionRows,
            commentId: comment.id,
            viewerId: principal.actorId,
          }),
        })),
      })),
    })
  })
})

const bodySchema = z
  .object({
    body: z.string().min(1).max(4000),
    threadId: z.string().min(1).optional(),
    replyToId: z.string().min(1).optional(),
    mentions: z.array(z.string().min(1)).max(20).optional(),
    commentId: z.string().min(1).optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  // LH-AUTH: a commenter may write, and the comment carries the person who wrote it. The author is
  // the verified principal, never the local-user constant: a member's comment recorded as the
  // owner's is a false record of who said what, and it would outlive every later audit.
  const principal = requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.comment')
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    let threadId = input.threadId
    if (!threadId) {
      threadId = ensureFooterThread(
        {
          id: `footer-${pageId}`,
          workspaceId,
          pageId,
          createdBy: principal.actorId,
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
        id: input.commentId ?? newId('c'),
        threadId,
        body: input.body,
        authorId: principal.actorId,
        replyToId: input.replyToId ?? null,
        mentionedUserIds: input.mentions,
      },
      {},
    )
    return Response.json({ comment: added.comment, thread: added.thread }, { status: 201 })
  })
})
