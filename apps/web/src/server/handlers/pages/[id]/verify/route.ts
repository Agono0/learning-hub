/**
 * /api/pages/[id]/verify (spec 04.35 PGS-464)
 *
 * POST { days: 30 | 90 | 180 | 365 } -> { ok, until }: the principal verifies the page until then.
 * DELETE -> { ok }: removes the verification. 404 when the page or the verification is missing.
 * An edit by anyone other than the verifier removes the state on its own; the workflow read says so.
 */
import { z } from 'zod'
import { unverifyPage, verifyPage } from '@learning-hub/db/repos/page-workflow'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'
import { refusal, type IdContext } from '../../_workflow'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const schema = z.object({ days: z.number().int() })

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  const body = await readJson(req, schema)
  const result = verifyPage({
    workspaceId,
    pageId: id,
    actorId: principal.actorId,
    days: body.days,
  })
  if (!result.ok) return refusal(result.problem, result.problem === 'not-found' ? 404 : 400)
  return Response.json({ ok: true, until: result.until })
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  const removed = unverifyPage({ workspaceId, pageId: id, actorId: principal.actorId })
  return removed ? Response.json({ ok: true }) : refusal('not-found', 404)
})
