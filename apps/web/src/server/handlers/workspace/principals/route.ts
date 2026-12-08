/**
 * GET /api/workspace/principals?workspaceId=&includeRemoved= — the member
 * list with the principal columns (spec 11 PRM-108).
 *
 * The default list hides removed rows (PRM-104 rule 4); `includeRemoved=1`
 * adds them so the `Show removed` toggle reads the same rows the audit trail
 * names. Every row carries its state, whether that state still allows a read,
 * and whether a picker may offer it, so the members table and the share dialog
 * render one answer instead of two guesses.
 */
import { z } from 'zod'
import { listPrincipals } from '@learning-hub/db/repos/principals'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'settings.workspace',
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  includeRemoved: z.enum(['0', '1']).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // The pin is read before the capability: a key pointed at another workspace is told so, rather
  // than learning which capability it would have needed.
  const query = readQuery(req, querySchema)
  requireKeyHolds(principal, 'settings.workspace')
  const principals = listPrincipals(query.workspaceId, {
    includeRemoved: query.includeRemoved === '1',
  })
  // The role and remove routes require the caller's own member id as `actorId` and check it
  // against the session (assertMemberClaim). This page had no way to know it, which is how both
  // of its writes came to be sent without one and rejected as invalid bodies.
  const selfMemberId = memberIdForActor(query.workspaceId, principal.actorId)
  return Response.json({ principals, selfMemberId })
})
