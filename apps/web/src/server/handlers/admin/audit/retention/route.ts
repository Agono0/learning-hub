/**
 * GET  /api/admin/audit/retention?workspaceId=&viewerMemberId= — the window in days and its bounds.
 * POST /api/admin/audit/retention { workspaceId, viewerMemberId } — run the retention job now:
 * delete whole days older than the window and write one `audit.retention_run` summary
 * (PRM-041 rule 4). Needs `settings.workspace`. The window itself is changed through
 * `/api/admin/settings` (key `auditRetentionDays`), which asks for a confirmation when it shortens.
 */
import { z } from 'zod'
import {
  AUDIT_RETENTION_DEFAULT_DAYS,
  AUDIT_RETENTION_MAX_DAYS,
  AUDIT_RETENTION_MIN_DAYS,
} from '@learning-hub/core/access/index'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import {
  auditRetentionDays,
  loadMemberCapabilities,
  runAuditRetention,
} from '@learning-hub/db/repos/workspace-audit-trail'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import type { Principal } from '@learning-hub/core/auth/index'
import { requirePrincipal, requireSessionOnly } from '@/lib/auth'

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
})

/** The capability is asked of the caller's own seat; a member named in the request is not read. */
function need(workspaceId: string, actorId: string, capability: string) {
  const who = loadMemberCapabilities(workspaceId, memberIdForActor(workspaceId, actorId))
  if (!who.capabilities.includes(capability)) {
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireSessionOnly(principal)
  const q = readQuery(req, querySchema)
  need(q.workspaceId, principal.actorId, 'audit.read')
  return Response.json({
    days: auditRetentionDays(q.workspaceId),
    default: AUDIT_RETENTION_DEFAULT_DAYS,
    min: AUDIT_RETENTION_MIN_DAYS,
    max: AUDIT_RETENTION_MAX_DAYS,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireSessionOnly(principal)
  const body = await readJson(req, querySchema)
  need(body.workspaceId, principal.actorId, 'settings.workspace')
  return Response.json(runAuditRetention(body.workspaceId))
})
