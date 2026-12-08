/**
 * Review requests (spec 09 COL-036): GET lists a page's requests or one person's, POST creates
 * one for a comment, block or page. Naming yourself as the assignee is refused.
 *
 * The page id arrives in the query or the body, so `pageScope` proves only a seat in the workspace;
 * `requirePageAccess` is what decides whether this caller may see or write the page it names, and a
 * page they cannot see answers 404 the way a missing one does (#5894). A member session is admitted
 * here for the same reason: the seat on the page is the grant, not ownership of the install.
 */
import { z } from 'zod'
import { REVIEW_STATES } from '@learning-hub/core/collaboration/reviews'
import { createReviewRequest, listReviewRequests } from '@learning-hub/db/repos/reviews'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { newId, pageScope, refuse, requirePageAccess } from '../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    pageId: z.string().optional(),
    assigneeId: z.string().optional(),
    openOnly: z.coerce.boolean().optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { workspaceId })
  const query = readQuery(req, querySchema)
  if (query.pageId)
    requirePageAccess(principal, workspaceId, query.pageId, 'content.read', 'read')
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
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const input = await readJson(req, createSchema)
  requirePageAccess(principal, workspaceId, input.pageId, 'content.edit', 'write')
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
