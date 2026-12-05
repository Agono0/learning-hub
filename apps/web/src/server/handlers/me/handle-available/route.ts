/**
 * GET /api/me/handle-available?handle=&workspaceId= — the inline uniqueness
 * check the account screen runs as the person types (spec 11 PRM-101 rule 2).
 *
 * It answers one boolean and never the list of handles, so the check cannot be
 * used to enumerate who is in a workspace.
 */
import { z } from 'zod'
import { listPrincipals } from '@learning-hub/db/repos/principals'
import { normalizeHandle, validateHandle } from '@learning-hub/core/workspace'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  handle: z.string().trim().min(1).max(64),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const query = readQuery(req, querySchema)
  // The check answers about one workspace's handles, so the caller has to hold a seat in that
  // workspace. Without this the route answers for any workspace id a caller names.
  requireWorkspaceMember(principal, query.workspaceId)
  const handle = normalizeHandle(query.handle)
  if (validateHandle(handle) !== null) {
    return Response.json({ available: false, reason: 'invalid' })
  }
  const taken = listPrincipals(query.workspaceId, { includeRemoved: true }).some(
    (row) => row.handle === handle && row.id !== principal.actorId,
  )
  return Response.json({ available: !taken })
})
