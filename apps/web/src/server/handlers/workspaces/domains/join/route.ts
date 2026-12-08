/**
 * POST /api/workspaces/domains/join — join a workspace through a verified
 * domain (INV-004 rules 4 and 5, spec 15.14). The join is confirmed by the
 * person, never silent; the seat limit stops it with a stated reason.
 *
 * The address in the body has to be the caller's own (`requireOwnAddress`). A
 * verified domain says which addresses may join a workspace; it says nothing
 * about who is typing one, so without that check the route seated whoever the
 * request named, at any workspace that had a domain verified.
 */
import { z } from 'zod'
import { joinViaDomain } from '@learning-hub/db/repos/workspace-admin'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requireOwnAddress, requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'
import { seatLimit } from '@/server/admin-console'

export const access = { public: false, scope: 'actor', capability: 'settings.domains' } as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  confirmedByJoiner: z.boolean(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'settings.domains')
  const body = await readJson(req, bodySchema)
  const email = requireOwnAddress(principal, body.email)
  // A domain join seats a new person, so it is new hosted work (SUS-001 rule 2). No member claim
  // sits in front of this route - the joiner is not a member yet - so the state is the only gate.
  assertHostedWorkAllowed(body.workspaceId)
  // The cap is the workspace's plan, not a number the joiner sends: the join route has no member
  // claim in front of it, so a request-carried limit let anyone with a domain address fill a
  // workspace past its seats (INV-004 rules 4 and 5).
  return Response.json(
    joinViaDomain(
      {
        workspaceId: body.workspaceId,
        email,
        confirmedByJoiner: body.confirmedByJoiner,
        actorId: principal.actorId,
      },
      { seatLimit: seatLimit(body.workspaceId, new Date().toISOString()) },
    ),
    { status: 201 },
  )
})
