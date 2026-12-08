/**
 * GET /api/admin/audit/export?workspaceId=&viewerMemberId=&format=csv|json — the whole log in
 * the chosen range (PRM-041). Needs `audit.read`; a member without it is refused. The export is
 * itself written to the log as `audit.exported` before the file is returned, so the next export
 * contains it.
 */
import { z } from 'zod'
import { AUDIT_RETENTION_DEFAULT_DAYS, type AuditFilter } from '@learning-hub/core/access/index'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { exportWorkspaceAudit } from '@learning-hub/db/repos/workspace-audit-read'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'audit.read',
} as const

const csv = (v: string | undefined) =>
  v
    ? v
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 50)
    : undefined

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  format: z.enum(['csv', 'json']).default('csv'),
  actors: z.string().max(2000).optional(),
  actions: z.string().max(2000).optional(),
  target: z.string().trim().max(200).optional(),
  from: z.string().max(40).optional(),
  to: z.string().max(40).optional(),
  retentionDays: z.coerce.number().int().min(30).max(730).default(AUDIT_RETENTION_DEFAULT_DAYS),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const q = readQuery(req, querySchema)
  // The log itself is what this route hands back, so it asks the PRINCIPAL for `audit.read`. The
  // repo's own check reads the member row's role, and a key minted by the owner carries the owner's
  // role whatever scopes it was issued with, so that check alone let a `page:read` key export the
  // whole log (#4878). The principal's capabilities are what the key was actually issued for.
  requirePrincipal(req, { capability: 'audit.read', workspaceId: q.workspaceId })
  // The export is the caller's own read of the log: the member it is recorded as, and whose
  // audit.read is asked for, comes from the principal.
  const viewerMemberId = memberIdForActor(q.workspaceId, principal.actorId)
  if (viewerMemberId === null)
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  const filter: AuditFilter = {
    actors: csv(q.actors),
    actions: csv(q.actions),
    target: q.target || undefined,
    from: q.from || undefined,
    to: q.to || undefined,
  }
  const out = exportWorkspaceAudit({
    workspaceId: q.workspaceId,
    viewerMemberId,
    format: q.format,
    filter,
    retentionDays: q.retentionDays,
  })
  const stamp = new Date().toISOString().slice(0, 10)
  return new Response(out.body, {
    headers: {
      'content-type': out.contentType,
      'content-disposition': `attachment; filename="audit-${stamp}.${q.format}"`,
      'x-audit-rows': String(out.rows),
      'x-audit-truncated': out.truncated ? '1' : '0',
      'cache-control': 'no-store',
    },
  })
})
