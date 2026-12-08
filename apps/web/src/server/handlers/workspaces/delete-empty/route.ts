/**
 * POST /api/workspaces/delete-empty — the one-step delete for an empty
 * workspace (WCR-004, spec 15.12): typed name confirmation, no grace
 * period, slug freed immediately. A workspace with content or history goes
 * through the two-step delete instead (rule 3).
 */
import { z } from 'zod'
import { deleteEmptyWorkspace } from '@learning-hub/db/repos/workspace-admin'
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
  typedName: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  // Deleting the workspace is hosted work; the repo refuses it too (SUS-001 rule 7).
  assertHostedWorkAllowed(body.workspaceId)
  requireKeyHolds(principal, 'settings.workspace')
  return Response.json(deleteEmptyWorkspace(body))
})
