/**
 * GET /api/admin/audit?workspaceId=&viewerMemberId= — one page of the workspace audit log
 * (PRM-040, PRM-041, PRM-045, PRM-046).
 *
 * Filters combine with AND, values inside one filter with OR. Paging is keyset on (at, id), so
 * a new event never shifts the next page. A range older than the retention window is clamped
 * and the answer says so. A reader who is not an active member gets an empty page, never a
 * refusal, so the screen cannot be used to confirm that events exist.
 */
import { z } from 'zod'
import {
  AUDIT_RETENTION_DEFAULT_DAYS,
  AUDIT_RETENTION_MAX_DAYS,
  AUDIT_RETENTION_MIN_DAYS,
  AUDIT_PAGE_DEFAULT,
  AUDIT_PAGE_MAX,
  type AuditFilter,
} from '@learning-hub/core/access/index'
import { hasCapability } from '@learning-hub/core/auth/index'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { queryWorkspaceAudit } from '@learning-hub/db/repos/workspace-audit-read'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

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
  actors: z.string().max(2000).optional(),
  actions: z.string().max(2000).optional(),
  target: z.string().trim().max(200).optional(),
  from: z.string().max(40).optional(),
  to: z.string().max(40).optional(),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(AUDIT_PAGE_MAX).default(AUDIT_PAGE_DEFAULT),
  retentionDays: z.coerce
    .number()
    .int()
    .min(AUDIT_RETENTION_MIN_DAYS)
    .max(AUDIT_RETENTION_MAX_DAYS)
    .default(AUDIT_RETENTION_DEFAULT_DAYS),
})

export const GET = withRoute(async (req: Request) => {
  // The capability is named at the identity call, not only checked below: a bare
  // `requirePrincipal(req)` refuses a key with `key_route_ungated` before this body runs, so the
  // refusal never said which capability was missing and the check below could never be reached.
  const principal = requirePrincipal(req, { capability: 'audit.read' })
  const q = readQuery(req, querySchema)
  // A key is pinned to the one workspace it was made for. Its owner's seat in another workspace
  // must not open that workspace's log through this key.
  if (principal.via === 'api_key' && principal.workspaceId !== q.workspaceId) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  // The log is the all-rows view, so reading it asks for `audit.read`: the capability the summary
  // route above it checks, and the one the nav gates /workspace-audit on. Without it the reach was
  // resolved from the caller's member row, and for a key that row is the key OWNER's seat - a
  // `page:read` key read every row of the log with the client metadata that seat carries (#2996).
  // No scope in the catalog stands for this capability, so a key cannot hold it.
  if (!hasCapability(principal, 'audit.read')) {
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  }
  const filter: AuditFilter = {
    actors: csv(q.actors),
    actions: csv(q.actions),
    target: q.target || undefined,
    from: q.from || undefined,
    to: q.to || undefined,
  }
  const result = queryWorkspaceAudit({
    workspaceId: q.workspaceId,
    // The reader is the caller's own seat: the view's reach (all rows or only its own) is decided
    // from the principal, so a query that names a member cannot widen or narrow it.
    viewerMemberId: memberIdForActor(q.workspaceId, principal.actorId),
    filter,
    cursor: q.cursor,
    limit: q.limit,
    retentionDays: q.retentionDays,
  })
  return Response.json({
    ...result,
    page: { default: AUDIT_PAGE_DEFAULT, max: AUDIT_PAGE_MAX },
    retention: {
      default: AUDIT_RETENTION_DEFAULT_DAYS,
      min: AUDIT_RETENTION_MIN_DAYS,
      max: AUDIT_RETENTION_MAX_DAYS,
    },
  })
})
