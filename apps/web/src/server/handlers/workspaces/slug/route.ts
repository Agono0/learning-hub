/**
 * POST /api/workspaces/slug — change a workspace slug (WCR-002 rules 5, 6
 * and 8): one free change inside the window, then a redirect from the old
 * slug, which is never reused while the redirect lives.
 */
import { z } from 'zod'
import { changeWorkspaceSlug } from '@learning-hub/db/repos/workspace-admin'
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
  newSlug: z.string().trim().min(3).max(40),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  // A slug change is a change to the workspace's identity (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  requireKeyHolds(principal, 'settings.workspace')
  return Response.json(changeWorkspaceSlug(body))
})
