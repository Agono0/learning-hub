/**
 * POST /api/pages/[id]/reviews { reviewers[1..10], dueDate?, note? }  request a review (spec 04.35
 * PGS-461). The page status moves to in review. Refusals carry a code: 400 for a bad reviewer list,
 * due day or note, 404 for a missing page, 409 { code: 'already-open' } while a review is open.
 * The author is the principal, never a body field.
 */
import { z } from 'zod'
import { requestPageReview } from '@learning-hub/db/repos/page-workflow'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'
import { refusal, type IdContext } from '../../_workflow'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const schema = z.object({
  reviewers: z.array(z.string().min(1).max(120)).max(20),
  dueDate: z.string().max(10).nullable().optional(),
  note: z.string().max(2000).nullable().optional(),
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  const body = await readJson(req, schema)
  const result = requestPageReview({
    workspaceId,
    pageId: id,
    actorId: principal.actorId,
    reviewers: body.reviewers,
    dueDate: body.dueDate,
    note: body.note,
  })
  if (!result.ok)
    return refusal(
      result.problem,
      result.problem === 'not-found' ? 404 : result.problem === 'already-open' ? 409 : 400,
    )
  return Response.json({ ok: true, review: result.review }, { status: 201 })
})
