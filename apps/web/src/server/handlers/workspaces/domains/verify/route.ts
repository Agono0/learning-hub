/**
 * POST /api/workspaces/domains/verify — record a domain verification result
 * (INV-004 rule 2, spec 15.14). The DNS or well-known-file proof itself is
 * hosted work; this stores the outcome with its date and method.
 */
import { z } from 'zod'
import { markDomainVerified } from '@learning-hub/db/repos/workspace-admin'
import { readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'settings.domains',
} as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  domainId: z.string().trim().min(1).max(200),
  method: z.enum(['dns-txt', 'well-known-file']),
  ok: z.boolean(),
})

export const POST = withRoute(async (req: Request) => {
  // Refuse an anonymous caller for its identity before its parameters are judged.
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // The route declares the capability register and join-switch already declare, and the repo
  // function checks it again: recording a verification is what lets a domain admit people.
  const principal = requirePrincipal(req, {
    capability: 'settings.domains',
    workspaceId: body.workspaceId,
  })
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  // Verifying a domain admits new people: new hosted work (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  return Response.json(markDomainVerified(body))
})
