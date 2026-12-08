/**
 * POST /api/workspace/principals/merge — merge two principals into one
 * (spec 11 PRM-101 rules 4 and 5).
 *
 * The body carries `listedGrantCount`: the number of grants the admin saw in
 * the confirmation dialog. A list that no longer matches the rows refuses the
 * merge, because the confirmation was given for a different set. Grants on a
 * page both accounts hold refuse it too, rather than picking a winner.
 */
import { z } from 'zod'
import { mergePrincipals } from '@learning-hub/db/repos/principals'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'settings.workspace',
} as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  fromId: z.string().trim().min(1).max(200),
  intoId: z.string().trim().min(1).max(200),
  listedGrantCount: z.number().int().min(0).max(10_000),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'settings.workspace')
  const body = await readJson(req, bodySchema)
  // `mergePrincipals` names the acting principal by its member ROW, and a session carries the
  // ACCOUNT id: the two are different strings in every row the product builds, so handing it the
  // account id refused the merge with "no member <account> in workspace". Resolve the row first.
  const selfMemberId = memberIdForActor(body.workspaceId, principal.actorId) ?? principal.actorId
  return Response.json(mergePrincipals({ ...body, actorId: selfMemberId }))
})
