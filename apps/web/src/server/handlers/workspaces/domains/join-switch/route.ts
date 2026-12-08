/**
 * POST /api/workspaces/domains/join-switch — turn domain join on or off
 * (INV-004 rules 1, 2 and 6, spec 15.14). Enabling needs a verified domain
 * and a stated non-owner role; disabling leaves existing members in place.
 */
import { z } from 'zod'
import { setDomainJoinEnabled } from '@learning-hub/db/repos/workspace-admin'
import { readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'settings.workspace',
} as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  domainId: z.string().trim().min(1).max(200),
  enable: z.boolean(),
  defaultRole: z.string().trim().min(1).max(50).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  // The domain join switch admits new people: new hosted work (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  requireKeyHolds(principal, 'settings.workspace')
  return Response.json(setDomainJoinEnabled(body))
})
