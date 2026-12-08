/**
 * Saved audit filters (PRM-045 rule 5). A saved filter is a named query per member and stores no
 * results. Needs `audit.read`, because the filter only makes sense over the full log.
 *
 * GET    /api/admin/audit/filters?workspaceId=&viewerMemberId=
 * POST   /api/admin/audit/filters { workspaceId, viewerMemberId, name, filter }
 * DELETE /api/admin/audit/filters?workspaceId=&viewerMemberId=&id=
 */
import { z } from 'zod'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import {
  deleteAuditFilter,
  listSavedAuditFilters,
  loadMemberCapabilities,
  saveAuditFilter,
} from '@learning-hub/db/repos/workspace-audit-trail'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'audit.read',
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  id: z.string().trim().min(1).max(100).optional(),
})
const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  name: z.string().trim().min(1).max(80),
  filter: z.record(z.string(), z.unknown()),
})

/** The caller's own seat, refused unless it holds audit.read. A named member is never read. */
function reader(workspaceId: string, actorId: string): string {
  const who = loadMemberCapabilities(workspaceId, memberIdForActor(workspaceId, actorId))
  if (!who.memberId || !who.capabilities.includes('audit.read')) {
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  }
  return who.memberId
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const q = readQuery(req, querySchema)
  // A saved filter is a query over the audit log, so the PRINCIPAL must hold `audit.read`: the
  // `reader` check below reads the member row's ROLE, and a key minted by the owner carries the
  // owner's role whatever scopes it was issued with (#4879).
  requirePrincipal(req, { capability: 'audit.read', workspaceId: q.workspaceId })
  const me = reader(q.workspaceId, principal.actorId)
  const filters = listSavedAuditFilters(q.workspaceId, me).map((f) => ({
    id: f.id,
    name: f.name,
    filter: f.filterJson,
  }))
  return Response.json({ filters })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // A saved filter is a query over the audit log, so the PRINCIPAL must hold `audit.read`: the
  // `reader` check below reads the member row's ROLE, and a key minted by the owner carries the
  // owner's role whatever scopes it was issued with (#4879).
  requirePrincipal(req, { capability: 'audit.read', workspaceId: body.workspaceId })
  const me = reader(body.workspaceId, principal.actorId)
  return Response.json(
    saveAuditFilter({
      workspaceId: body.workspaceId,
      principalId: me,
      name: body.name,
      filter: body.filter,
    }),
  )
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const q = readQuery(req, querySchema)
  if (!q.id) throw new ApiError(400, 'id is required')
  // A saved filter is a query over the audit log, so the PRINCIPAL must hold `audit.read`: the
  // `reader` check below reads the member row's ROLE, and a key minted by the owner carries the
  // owner's role whatever scopes it was issued with (#4879).
  requirePrincipal(req, { capability: 'audit.read', workspaceId: q.workspaceId })
  const me = reader(q.workspaceId, principal.actorId)
  const removed = deleteAuditFilter({ workspaceId: q.workspaceId, principalId: me, id: q.id })
  return Response.json({ removed })
})
