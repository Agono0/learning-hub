/**
 * POST /api/admin/workspace/delete/confirm — the second step (ADX-006 rule
 * 4, spec 15.4): due, not canceled, fresh owner confirmation. Without it
 * nothing is deleted. Completion removes hosted data and keeps local copies
 * (rule 8); the record keeps id, dates and actor, no content (rule 9).
 */
import { z } from 'zod'
import { confirmWorkspaceDelete } from '@learning-hub/db/repos/workspace-admin'
import { readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'danger.delete-workspace',
} as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  freshConfirmation: z.boolean(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  // The read above names the capability this write needs, for the same workspace. It is asked for
  // here, after the identity refusal and after the body is parsed, on purpose: an anonymous caller
  // must be judged by its identity before its parameters are read, and a reviewer who moves this
  // call up to the top of the handler changes which refusal that caller gets.
  requirePrincipal(req, { capability: 'danger.delete-workspace', workspaceId: body.workspaceId })
  // Confirming a delete is hosted work; the repo refuses it too (SUS-001 rule 7).
  assertHostedWorkAllowed(body.workspaceId)
  return Response.json(confirmWorkspaceDelete(body))
})
