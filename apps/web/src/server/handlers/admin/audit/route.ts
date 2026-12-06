/**
 * GET /api/admin/audit?workspaceId= — one page of the workspace audit log
 * (PRM-040, PRM-041, PRM-045, PRM-046).
 *
 * The log needs `audit.read`, the capability admin/audit/summary already asks for. A session's
 * reach is its seat, which the owner holds everywhere; a key's is its own scopes, so a key
 * minted for something else cannot read the log as its owner. The pin check inside `readQuery`
 * still answers first, so a key pointed at another workspace is refused as `wrong_workspace`.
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
import { memberIdForActor, queryWorkspaceAudit } from '@learning-hub/db'
import { readQuery, withRoute } from '@/lib/api'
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
  const principal = requirePrincipal(req)
  const q = readQuery(req, querySchema)
  // A key reads the log only if its own scopes carry audit.read; a session's reach is its seat.
  requireKeyHolds(principal, 'audit.read')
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
