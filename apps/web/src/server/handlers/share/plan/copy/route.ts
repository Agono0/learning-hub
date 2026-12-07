/**
 * POST /api/share/plan/copy — copy a shared plan into the signed-in account (PLN-232 rules 4, 5).
 * GET  /api/share/plan/copy — the plans this account has copied.
 *
 * Unlike the viewer route this one needs a signed-in account, because a copy belongs to someone.
 * Every way the share can refuse (unknown token, withdrawn, a stranger on an invite share) answers
 * the same 404 as the viewer route; `copy-off` and `countdown-has-no-plan` are 403 because the
 * viewer already holds a link that opened, so naming the reason leaks nothing.
 */
import { z } from 'zod'
import { jsonError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requireOwnerHandle, requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { copySharedPlanIntoAccount, listPlanCopies } from '@learning-hub/db/repos/plan-copies'

const bodySchema = z.object({
  token: z.string().min(1).max(200),
  today: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'sharing.publish')
  const { token, today } = await readJson(req, bodySchema)
  const result = copySharedPlanIntoAccount({
    token,
    viewerId: principal.actorId,
    signedInHandle: requireOwnerHandle(principal),
    today: today ?? new Date().toISOString().slice(0, 10),
  })
  if (!result.ok) {
    if (result.refusal === 'not-found')
      return jsonError(404, 'This link is not available', undefined, 'not_found')
    return jsonError(
      403,
      result.refusal === 'copy-off'
        ? 'The owner did not allow copying'
        : 'A countdown has no plan to copy',
      undefined,
      result.refusal === 'copy-off' ? 'copy_off' : 'countdown_has_no_plan',
    )
  }
  return Response.json({ ok: true, plan: result.plan })
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  // A member lists the plans their own account copied, with a seat in the workspace they joined;
  // the owner holds one everywhere. The list is read by actor id, so the seat is the whole check.
  if (!principal.isOwner) requireWorkspaceMember(principal, principal.workspaceId ?? '')
  return Response.json({ plans: listPlanCopies(principal.actorId) })
})
