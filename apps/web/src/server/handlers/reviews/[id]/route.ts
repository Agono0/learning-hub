/**
 * One review request (spec 09 COL-036): accept, decline with a reason, complete, or cancel.
 * Only the assignee answers; only the assigner cancels; anything else answers 403.
 */
import { z } from 'zod'
import { answerReview } from '@learning-hub/db/repos/reviews'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { notFound, pageScope, refuse } from '../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

type Context = { params: Promise<{ id: string }> }

const schema = z
  .object({
    action: z.enum(['accept', 'decline', 'complete', 'cancel']),
    reason: z.string().min(1).max(40).optional(),
  })
  .strict()

export const PATCH = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req)
  pageScope(req, 'content.edit')
  const { id } = await ctx.params
  if (!id) notFound('Review request')
  const input = await readJson(req, schema)
  const decision = answerReview({
    id,
    actorId: principal.actorId,
    action: input.action,
    reason: input.reason,
  })
  if (!decision.ok) refuse(decision.key)
  return Response.json({ ok: true, request: decision.request, notify: decision.notify })
})
