/**
 * /api/pages/[id]/reviews/[reviewId] (spec 04.35 PGS-461, PGS-462)
 *
 * POST { action: 'approve' | 'changes', comment? } -> the reviewer votes. 403 { code: 'not-reviewer' }
 *      for anyone not named, 409 { code: 'closed' } once the review is no longer open.
 * POST { action: 'snooze' } -> the reviewer snoozes the reminder one day.
 * DELETE -> the author cancels an open review (403 { code: 'not-author' } for anyone else).
 *
 * The voter is the principal, never a body field.
 */
import { z } from 'zod'
import { cancelReview, snoozeReview, voteReview } from '@learning-hub/db/repos/page-workflow'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../route'
import { refusal } from '../../../_workflow'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

type Ctx = { params: Promise<{ id: string; reviewId: string }> }

const schema = z.object({
  action: z.enum(['approve', 'changes', 'snooze']),
  comment: z.string().max(4000).nullable().optional(),
})
const VOTE_STATUS = {
  'not-found': 404,
  'not-reviewer': 403,
  closed: 409,
  'comment-too-long': 400,
} as const

export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const { id: pageId, reviewId } = await ctx.params
  const body = await readJson(req, schema)
  if (body.action === 'snooze') {
    const done = snoozeReview({ workspaceId, pageId, reviewId, userId: principal.actorId })
    return done ? Response.json({ ok: true }) : refusal('not-reviewer', 403)
  }
  const result = voteReview({
    workspaceId,
    pageId,
    reviewId,
    userId: principal.actorId,
    vote: body.action,
    comment: body.comment,
  })
  if (!result.ok) return refusal(result.problem, VOTE_STATUS[result.problem])
  return Response.json({ ok: true, review: result.review })
})

export const DELETE = withRoute(async (req: Request, ctx: Ctx) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const { id: pageId, reviewId } = await ctx.params
  const result = cancelReview({ workspaceId, pageId, reviewId, actorId: principal.actorId })
  if (!result.ok)
    return refusal(
      result.problem,
      result.problem === 'not-found' ? 404 : result.problem === 'not-author' ? 403 : 409,
    )
  return Response.json({ ok: true })
})
