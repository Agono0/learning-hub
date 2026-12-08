import { z } from 'zod'
import { getGoal, linkGoalQuote, unlinkGoalQuote } from '@learning-hub/db/repos/goals'
import { getQuote, listQuotesForGoal } from '@learning-hub/db/repos/quotes'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal, type Principal } from '@/lib/auth'
import { requireRowInCallerWorkspace } from '@/server/row-workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

type Params = { params: Promise<{ id: string }> }

const pinSchema = z.object({ quoteId: z.coerce.number().int().min(1) })

async function goalId(params: Params['params'], principal: Principal): Promise<number> {
  const { id } = await params
  const n = Number(id)
  if (!Number.isInteger(n) || n < 1) throw new ApiError(400, 'Invalid id')
  const goal = getGoal(n)
  if (!goal) throw new ApiError(404, 'Goal not found')
  requireRowInCallerWorkspace(goal.workspaceId, principal.workspaceId)
  return n
}

/** GET /api/goals/[id]/quotes lists the quotes pinned to a goal (QTS-401). */
export const GET = withRoute(async (req: Request, { params }: Params) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const id = await goalId(params, principal)
  return Response.json({ quotes: listQuotesForGoal(id) })
})

/** POST /api/goals/[id]/quotes { quoteId } pins a quote; pinning twice is a safe no-op. */
export const POST = withRoute(async (req: Request, { params }: Params) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const id = await goalId(params, principal)
  const body = await readJson(req, pinSchema)
  const quote = getQuote(body.quoteId)
  if (!quote) throw new ApiError(404, 'Quote not found')
  requireRowInCallerWorkspace(quote.workspaceId, principal.workspaceId)
  linkGoalQuote(id, body.quoteId)
  return Response.json({ quotes: listQuotesForGoal(id) }, { status: 201 })
})

/** DELETE /api/goals/[id]/quotes { quoteId } removes one pin. */
export const DELETE = withRoute(async (req: Request, { params }: Params) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const id = await goalId(params, principal)
  const body = await readJson(req, pinSchema)
  unlinkGoalQuote(id, body.quoteId)
  return Response.json({ quotes: listQuotesForGoal(id) })
})
