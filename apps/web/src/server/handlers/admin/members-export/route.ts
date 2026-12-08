/**
 * GET /api/admin/members-export?workspaceId=&actorId= : the member roster as a CSV download
 * (MEX-001). Owners and admins get everyone and pending invitations; anyone else gets only
 * their own row. Generated on request: at roster scale there is no job and no expiring link.
 */
import { z } from 'zod'
import { exportRoster } from '@learning-hub/db/repos/admin-export'
import { readQuery, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { l7Guard } from '../../l7-errors'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'members.read',
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { workspaceId, actorId } = readQuery(req, querySchema)
  // The roster is every member's name, address, role and join state in one file, so it asks for
  // `members.read` - the capability the member list itself asks for (#4872). The repo still decides
  // how much of the roster this caller sees; the capability decides whether they see any of it.
  requirePrincipal(req, { capability: 'members.read', workspaceId })
  assertMemberClaim(principal, workspaceId, actorId)
  const out = l7Guard(() => exportRoster(workspaceId, actorId))
  return new Response(out.csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="members.csv"',
      'cache-control': 'no-store',
      'x-row-count': String(out.rowCount),
    },
  })
})
