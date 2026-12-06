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
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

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
  // A key borrows its owner's seat, and the check below reads the caller's member ROW: for a key
  // that row is the owner's, so it carries `audit.read` and any key the owner ever minted passed -
  // a `page:read` key exported the whole log (#4941). A key's reach is its own capabilities, asked
  // here before the member row is resolved. No scope in `SCOPE_CAPABILITIES` stands for
  // `audit.read`, so a key is refused whatever it holds. The same companion check
  // `requireWorkspaceOwner` carries for the audit log itself.
  requireKeyHolds(principal, 'audit.read')
  const q = readQuery(req, querySchema)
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
