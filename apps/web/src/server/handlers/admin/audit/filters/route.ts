/**
 * Saved audit filters (PRM-045 rule 5). A saved filter is a named query per member and stores no
 * results. Needs `audit.read`, because the filter only makes sense over the full log.
 *
 * GET    /api/admin/audit/filters?workspaceId=&viewerMemberId=
 * POST   /api/admin/audit/filters { workspaceId, viewerMemberId, name, filter }
 * DELETE /api/admin/audit/filters?workspaceId=&viewerMemberId=&id=
 */
import { z } from 'zod'
import {
  deleteAuditFilter,
  listSavedAuditFilters,
  loadMemberCapabilities,
  saveAuditFilter,
} from '@learning-hub/db/repos/workspace-audit-trail'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  viewerMemberId: z.string().trim().min(1).max(200),
  id: z.string().trim().min(1).max(100).optional(),
})
const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  viewerMemberId: z.string().trim().min(1).max(200),
  name: z.string().trim().min(1).max(80),
  filter: z.record(z.string(), z.unknown()),
})

function reader(workspaceId: string, memberId: string): string {
  const who = loadMemberCapabilities(workspaceId, memberId)
  if (!who.memberId || !who.capabilities.includes('audit.read')) {
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  }
  return who.memberId
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const q = readQuery(req, querySchema)
  const me = reader(q.workspaceId, q.viewerMemberId)
  const filters = listSavedAuditFilters(q.workspaceId, me).map((f) => ({
    id: f.id,
    name: f.name,
    filter: f.filterJson,
  }))
  return Response.json({ filters })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const me = reader(body.workspaceId, body.viewerMemberId)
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
  requirePrincipal(req)
  const q = readQuery(req, querySchema)
  if (!q.id) throw new ApiError(400, 'id is required')
  const me = reader(q.workspaceId, q.viewerMemberId)
  const removed = deleteAuditFilter({ workspaceId: q.workspaceId, principalId: me, id: q.id })
  return Response.json({ removed })
})
