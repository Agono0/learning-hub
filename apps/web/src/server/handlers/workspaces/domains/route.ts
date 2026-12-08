/**
 * POST /api/workspaces/domains — register a join domain (INV-004, spec
 * 15.14). A public email provider is refused with the reason (rule 3); the
 * join switch stays off until the domain verifies (rule 2).
 */
import { z } from 'zod'
import { listWorkspaceDomains, registerDomain } from '@learning-hub/db/repos/workspace-admin'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertMemberClaim, requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'settings.domains',
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  domain: z.string().trim().min(3).max(253),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  // Registering a domain admits new people: new hosted work (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  requireKeyHolds(principal, 'settings.domains')
  return Response.json(registerDomain(body), { status: 201 })
})

/**
 * GET /api/workspaces/domains?workspaceId= : the join domains with the state the admin panel must
 * show (INV-004 rule 2): whether it is verified, when, by which method, the role a join grants and
 * whether the switch is on. Read only; the writes above are the only ones.
 */
export const GET = withRoute(async (req: Request) => {
  // Refuse an anonymous caller for its identity before its parameters are judged.
  requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  // settings.domains, not just a session: a domain list names the tenant's join surface.
  requirePrincipal(req, { capability: 'settings.domains', workspaceId })
  return Response.json({ domains: listWorkspaceDomains(workspaceId) })
})
