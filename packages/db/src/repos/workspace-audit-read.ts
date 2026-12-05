/**
 * Reading the workspace audit log (PRM-041, PRM-045, PRM-046). Read only, apart from the one
 * `audit.exported` row an export writes (PRM-041 rule 2). The pure rules live in
 * `@learning-hub/core/access`; this file loads rows and resolves who the reader is.
 *
 * The reader is a member id, like every other admin route today (the app has no session
 * layer yet). A reader who is not an active member of the workspace is treated as a guest and
 * gets an empty list, never a refusal, so the page cannot confirm that events exist (PRM-046
 * rule 3). Full-log reads need the `audit.read` capability, held by admin and owner.
 */
import { and, desc, eq, gte, isNull, lte } from 'drizzle-orm'
import {
  AUDIT_PAGE_DEFAULT,
  checkExportSize,
  clampRange,
  compareAudit,
  emptyKind,
  exportCsv,
  exportJson,
  matchesFilter,
  pageAudit,
  visibleRows,
  type AuditFilter,
  type AuditRow,
  type Viewer,
} from '@learning-hub/core/access/index'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { workspaceAuditLog, workspaceMembers, workspaces } from '../schema'
import {
  appendAuditEvent,
  auditRetentionDays,
  loadMemberCapabilities,
  recordDenial,
} from './workspace-audit-trail'

/** Rows read per request, after the range is applied in SQL. A larger log is cut and says so. */
export const AUDIT_SCAN_LIMIT = 50_000

/** One row of the workspace picker: id, name and slug, and nothing else. */
export interface AuditableWorkspace {
  id: string
  name: string
  slug: string
}

/**
 * The workspaces a caller may point the audit screens at (PRM-041).
 *
 * Scoped in the query rather than filtered after it: a member's rows are joined to their own live
 * seat, so a workspace they hold no seat in is never read, and a deleted workspace is not offered
 * at all. The permission is the one the audited surfaces themselves require, `audit.read`: a
 * member's list is the workspaces where their role holds it. The install owner holds every
 * capability and is seated in every live workspace (`principalActive` in ./owner-auth), so their
 * list is the live workspaces.
 *
 * The previous version took no caller at all and returned every row in the table, deleted
 * workspaces included, to whoever reached the route.
 */
export function listAuditableWorkspaces(
  input: { actorId: string; isOwner: boolean },
  opts: { db?: LearningHubDB } = {},
): AuditableWorkspace[] {
  const db = opts.db ?? getDb()
  const live = isNull(workspaces.deletedAt)
  if (input.isOwner) {
    return db
      .select({ id: workspaces.id, name: workspaces.name, slug: workspaces.slug })
      .from(workspaces)
      .where(live)
      .all()
      .sort((a, b) => a.name.localeCompare(b.name))
  }
  const seats = db
    .select({
      id: workspaces.id,
      name: workspaces.name,
      slug: workspaces.slug,
      memberId: workspaceMembers.id,
    })
    .from(workspaces)
    .innerJoin(
      workspaceMembers,
      and(
        eq(workspaceMembers.workspaceId, workspaces.id),
        eq(workspaceMembers.actorId, input.actorId),
        eq(workspaceMembers.state, 'active'),
        isNull(workspaceMembers.removedAt),
      ),
    )
    .where(live)
    .all()
  return seats
    .filter((row) =>
      loadMemberCapabilities(row.id, row.memberId, { db }).capabilities.includes('audit.read'),
    )
    .map((row) => ({ id: row.id, name: row.name, slug: row.slug }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** Who is reading: their member id, and whether their role holds `audit.read`. */
export function resolveAuditViewer(
  workspaceId: string,
  memberId: string | null | undefined,
  opts: { db?: LearningHubDB } = {},
): Viewer {
  const who = loadMemberCapabilities(workspaceId, memberId, opts)
  return { memberId: who.memberId, canReadAll: who.capabilities.includes('audit.read') }
}

/** A stored row as the screen and export see it: no hash, and client details only for admins. */
function toAuditRow(r: typeof workspaceAuditLog.$inferSelect, canReadAll: boolean): AuditRow {
  const { prevHash: _prevHash, clientMetaJson, ...rest } = r
  void _prevHash
  return (canReadAll ? { ...rest, clientMeta: clientMetaJson } : rest) as AuditRow
}

function loadRows(
  db: LearningHubDB,
  workspaceId: string,
  range: { from: string; to: string },
  canReadAll: boolean,
): { rows: AuditRow[]; truncated: boolean } {
  const rows = db
    .select()
    .from(workspaceAuditLog)
    .where(
      and(
        eq(workspaceAuditLog.workspaceId, workspaceId),
        gte(workspaceAuditLog.at, range.from),
        lte(workspaceAuditLog.at, range.to),
      ),
    )
    .orderBy(desc(workspaceAuditLog.at))
    .limit(AUDIT_SCAN_LIMIT + 1)
    .all()
  const truncated = rows.length > AUDIT_SCAN_LIMIT
  return {
    rows: (truncated ? rows.slice(0, AUDIT_SCAN_LIMIT) : rows).map((r) =>
      toAuditRow(r, canReadAll),
    ),
    truncated,
  }
}

export interface AuditQuery {
  workspaceId: string
  viewerMemberId?: string | null
  filter?: AuditFilter
  cursor?: string
  limit?: number
  retentionDays?: number
  /** The self view (PRM-046 rule 2): never the full log, and no client details, even for an admin. */
  selfOnly?: boolean
}

export function queryWorkspaceAudit(
  q: AuditQuery,
  opts: { db?: LearningHubDB; nowMs?: number } = {},
) {
  const db = opts.db ?? getDb()
  const nowMs = opts.nowMs ?? Date.now()
  const resolved = resolveAuditViewer(q.workspaceId, q.viewerMemberId, { db })
  const viewer = q.selfOnly ? { ...resolved, canReadAll: false } : resolved
  const range = clampRange(
    q.filter?.from,
    q.filter?.to,
    q.retentionDays ?? auditRetentionDays(q.workspaceId, { db }),
    nowMs,
  )
  if (range.inverted) {
    return {
      rows: [] as AuditRow[],
      nextCursor: null,
      empty: 'none_in_range' as const,
      clamped: range.clamped,
      truncated: false,
      canReadAll: viewer.canReadAll,
      range,
    }
  }
  const loaded = loadRows(db, q.workspaceId, range, viewer.canReadAll)
  const inRange = visibleRows(loaded.rows, viewer).sort(compareAudit)
  const filtered = inRange.filter((r) =>
    matchesFilter(r, { ...q.filter, from: undefined, to: undefined }),
  )
  const page = pageAudit(filtered, q.cursor, q.limit ?? AUDIT_PAGE_DEFAULT)
  return {
    rows: page.rows,
    nextCursor: page.nextCursor,
    empty: emptyKind(filtered.length, inRange.length),
    clamped: range.clamped,
    truncated: loaded.truncated,
    canReadAll: viewer.canReadAll,
    range,
  }
}

/**
 * Export the full log in a range (PRM-041). Needs `audit.read`; a member without it gets a
 * ValidationError. The export itself is audited as `audit.exported` (rule 2).
 */
export function exportWorkspaceAudit(
  input: {
    workspaceId: string
    viewerMemberId: string
    format: 'csv' | 'json'
    filter?: AuditFilter
    retentionDays?: number
  },
  opts: { db?: LearningHubDB; nowMs?: number } = {},
) {
  const db = opts.db ?? getDb()
  const nowMs = opts.nowMs ?? Date.now()
  const viewer = resolveAuditViewer(input.workspaceId, input.viewerMemberId, { db })
  if (!viewer.canReadAll || !viewer.memberId) {
    // A member who is refused an export is a sensitive denial (PRM-047); a non-member leaves nothing.
    const who = loadMemberCapabilities(input.workspaceId, input.viewerMemberId, { db })
    if (who.active && who.memberId) {
      recordDenial(
        {
          workspaceId: input.workspaceId,
          actor: who.memberId,
          capabilityId: 'audit.read',
          resolvedRole: who.role,
          decisionSource: 'workspace_role',
          kind: 'action',
          target: input.workspaceId,
        },
        { db, nowMs },
      )
    }
    throw new ValidationError('your role does not include "audit.read"')
  }
  const range = clampRange(
    input.filter?.from,
    input.filter?.to,
    input.retentionDays ?? auditRetentionDays(input.workspaceId, { db }),
    nowMs,
  )
  const loaded = range.inverted
    ? { rows: [], truncated: false }
    : loadRows(db, input.workspaceId, range, true)
  const rows = loaded.rows
    .filter((r) => matchesFilter(r, { ...input.filter, from: undefined, to: undefined }))
    .sort(compareAudit)
  const size = checkExportSize(rows.length)
  if (!size.ok) throw new ValidationError(`range_too_large: at most ${size.max} rows per export`)
  const exportedAt = new Date(nowMs).toISOString()
  appendAuditEvent(db, {
    workspaceId: input.workspaceId,
    actor: viewer.memberId,
    action: 'audit.exported',
    target: input.workspaceId,
    oldValue: null,
    newValue: { format: input.format, rows: rows.length, from: range.from, to: range.to },
    at: exportedAt,
  })
  return {
    body: input.format === 'csv' ? exportCsv(rows) : exportJson(rows, exportedAt),
    rows: rows.length,
    contentType: input.format === 'csv' ? 'text/csv; charset=utf-8' : 'application/json',
    truncated: loaded.truncated,
  }
}
