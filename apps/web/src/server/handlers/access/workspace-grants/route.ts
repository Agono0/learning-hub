/**
 * GET /api/access/workspace-grants?workspaceId= - every page grant in a workspace (the owner's
 * access grant panel, spec 11 PRM-004).
 *
 * Owner only: `requirePrincipal` refuses a member session, so a member cannot list who else has
 * access. The list is read-only. Revoking goes through `DELETE /api/pages/[id]/grants`, the one
 * revoke path, so its guards (the last manager keeps the page) are not copied here.
 */
import { z } from 'zod'
import { listWorkspaceGrants } from '@learning-hub/db/repos/workspace-grants'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'members.read' } as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'members.read' })
  const { workspaceId } = readQuery(req, querySchema)
  requirePrincipal(req, { workspaceId })
  const result = listWorkspaceGrants(workspaceId)
  if (!result) throw new ApiError(404, 'Workspace not found', undefined, 'not_found')
  const live = result.grants.filter((g) => g.state !== 'expired')
  return Response.json({
    workspaceName: result.workspaceName,
    grants: result.grants,
    summary: {
      total: result.grants.length,
      live: live.length,
      expired: result.grants.length - live.length,
    },
  })
})
