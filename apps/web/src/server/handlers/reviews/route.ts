/**
 * Review requests (spec 09 COL-036): GET lists a page's requests or one person's, POST creates
 * one for a comment, block or page. Naming yourself as the assignee is refused.
 */
import { z } from 'zod'
import { REVIEW_STATES } from '@learning-hub/core/collaboration/reviews'
import { createReviewRequest, listReviewRequests } from '@learning-hub/db/repos/reviews'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { newId, pageAction, pageScope, refuse, scopedPage } from '../pages/_collab'

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    pageId: z.string().optional(),
    assigneeId: z.string().optional(),
    openOnly: z.coerce.boolean().optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req, 'content.read')
  const query = readQuery(req, querySchema)
  if (query.pageId) await pageAction(() => scopedPage(query.pageId!, workspaceId))
  const requests = listReviewRequests({
    pageId: query.pageId,
    assigneeId: query.assigneeId,
    openOnly: query.openOnly,
  })
  return Response.json({ ok: true, requests, states: REVIEW_STATES })
})

const createSchema = z
  .object({
    targetKind: z.enum(['comment', 'block', 'page']),
    targetId: z.string().min(1),
    pageId: z.string().min(1),
    assigneeId: z.string().min(1),
    dueAt: z.number().int().min(0).nullable().optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const workspaceId = pageScope(req, 'content.edit')
  const input = await readJson(req, createSchema)
  await pageAction(() => scopedPage(input.pageId, workspaceId))
  const outcome = createReviewRequest({
    id: newId('rev'),
    targetKind: input.targetKind,
    targetId: input.targetId,
    pageId: input.pageId,
    assigneeId: input.assigneeId,
    assignerId: principal.actorId,
    dueAt: input.dueAt ?? null,
  })
  if (!outcome.ok) refuse(outcome.key)
  return Response.json({ ok: true, request: outcome.request }, { status: 201 })
})
