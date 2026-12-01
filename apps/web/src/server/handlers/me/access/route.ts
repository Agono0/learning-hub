/**
 * GET /api/me/access?workspaceId=&pageId= — the caller's effective role at a
 * scope, plus the workspace revision it was read at (spec 11 PRM-102).
 *
 * The client re-reads this on window focus and after the server's
 * invalidation event (rule 3), and compares the revision: a role change bumps
 * it, so a stale tab learns about the change on its next read instead of
 * trusting a cached answer. A downgrade comes back with the previous role
 * named so the toast can say what the new one is, and with `readOnly` true so
 * an open editor keeps its draft and stops saving (rule 5).
 */
import { z } from 'zod'
import {
  BUILTIN_ROLE_CAPABILITIES,
  principalStateAccess,
  type PrincipalState,
} from '@learning-hub/core/workspace'
import { accessRevision, listPrincipals } from '@learning-hub/db'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  pageId: z.string().trim().min(1).max(200).optional(),
  /** The role the client last saw, so a downgrade can be named. */
  since: z.string().trim().max(50).optional(),
})

/** The answer the client acts on, for one member row. */
export function accessFor(member: { role: string; state: PrincipalState }, previousRole?: string) {
  const access = principalStateAccess(member.state)
  const capabilities: readonly string[] = BUILTIN_ROLE_CAPABILITIES[member.role as never] ?? []
  const canWrite = access.canRead && capabilities.includes('content.edit')
  return {
    role: member.role,
    state: member.state,
    canRead: access.canRead,
    canWrite,
    readOnly: access.canRead && !canWrite,
    downgradedFrom: previousRole && previousRole !== member.role ? previousRole : undefined,
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const query = readQuery(req, querySchema)
  const member = listPrincipals(query.workspaceId, { includeRemoved: true }).find(
    (row) => row.id === principal.actorId,
  )
  if (!member) {
    // PRM-102 rule 4: a removed principal is refused on the next request, not
    // after the cache window, so an unknown row answers with no access at all.
    return Response.json({
      role: null,
      state: 'deleted',
      canRead: false,
      canWrite: false,
      readOnly: true,
    })
  }
  return Response.json({
    workspaceId: query.workspaceId,
    pageId: query.pageId ?? null,
    revision: accessRevision(query.workspaceId),
    ...accessFor(member, query.since),
  })
})
