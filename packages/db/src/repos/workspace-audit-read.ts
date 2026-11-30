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
import { and, desc, eq, gte, lte } from 'drizzle-orm'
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
import { resolveRoleCapabilities, type BuiltinRole } from '@learning-hub/core/workspace'
import { getDb, type LearningHubDB } from '../index'
import { ValidationError } from '../review-service'
import { workspaceAuditLog, workspaceMembers, workspaceRoles, workspaces } from '../schema'

/** Rows read per request, after the range is applied in SQL. A larger log is cut and says so. */
export const AUDIT_SCAN_LIMIT = 50_000

export function listWorkspacesForAdmin(opts: { db?: LearningHubDB } = {}) {
  const db = opts.db ?? getDb()
  return db
    .select({ id: workspaces.id, name: workspaces.name, slug: workspaces.slug })
    .from(workspaces)
    .all()
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** Who is reading: their member id, and whether their role holds `audit.read`. */
export function resolveAuditViewer(
  workspaceId: string,
  memberId: string | null | undefined,
  opts: { db?: LearningHubDB } = {},
): Viewer {
  const db = opts.db ?? getDb()
  if (!memberId) return { memberId: null, canReadAll: false }
  const m = db
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.id, memberId)))
    .all()[0]
  if (!m || m.removedAt || m.state !== 'active') return { memberId: null, canReadAll: false }
  let base: BuiltinRole | null = null
  let caps: readonly string[] | undefined
  if ((['owner', 'admin', 'editor', 'commenter', 'viewer'] as string[]).includes(m.role)) {
    base = m.role as BuiltinRole
  } else {
    const custom = db.select().from(workspaceRoles).where(eq(workspaceRoles.id, m.role)).all()[0]
    if (custom && custom.workspaceId === workspaceId) {
      base = custom.baseRole as BuiltinRole
      caps = custom.capabilities
    }
  }
  const held = base ? resolveRoleCapabilities({ baseRole: base, capabilities: caps }) : []
  return { memberId: m.id, canReadAll: held.includes('audit.read') }
}

function loadRows(
  db: LearningHubDB,
  workspaceId: string,
  range: { from: string; to: string },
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
    .all() as AuditRow[]
  const truncated = rows.length > AUDIT_SCAN_LIMIT
  return { rows: truncated ? rows.slice(0, AUDIT_SCAN_LIMIT) : rows, truncated }
}

export interface AuditQuery {
  workspaceId: string
  viewerMemberId?: string | null
  filter?: AuditFilter
  cursor?: string
  limit?: number
  retentionDays?: number
}

export function queryWorkspaceAudit(
  q: AuditQuery,
  opts: { db?: LearningHubDB; nowMs?: number } = {},
) {
  const db = opts.db ?? getDb()
  const nowMs = opts.nowMs ?? Date.now()
  const viewer = resolveAuditViewer(q.workspaceId, q.viewerMemberId, { db })
  const range = clampRange(q.filter?.from, q.filter?.to, q.retentionDays ?? 90, nowMs)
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
  const loaded = loadRows(db, q.workspaceId, range)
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
    throw new ValidationError('your role does not include "audit.read"')
  }
  const range = clampRange(input.filter?.from, input.filter?.to, input.retentionDays ?? 90, nowMs)
  const loaded = range.inverted
    ? { rows: [], truncated: false }
    : loadRows(db, input.workspaceId, range)
  const rows = loaded.rows
    .filter((r) => matchesFilter(r, { ...input.filter, from: undefined, to: undefined }))
    .sort(compareAudit)
  const size = checkExportSize(rows.length)
  if (!size.ok) throw new ValidationError(`range_too_large: at most ${size.max} rows per export`)
  const exportedAt = new Date(nowMs).toISOString()
  db.insert(workspaceAuditLog)
    .values({
      workspaceId: input.workspaceId,
      actor: viewer.memberId,
      action: 'audit.exported',
      target: input.workspaceId,
      oldValue: null,
      newValue: { format: input.format, rows: rows.length, from: range.from, to: range.to },
      at: exportedAt,
    })
    .run()
  return {
    body: input.format === 'csv' ? exportCsv(rows) : exportJson(rows, exportedAt),
    rows: rows.length,
    contentType: input.format === 'csv' ? 'text/csv; charset=utf-8' : 'application/json',
    truncated: loaded.truncated,
  }
}
