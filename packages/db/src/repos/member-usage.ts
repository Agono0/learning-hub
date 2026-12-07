/**
 * Per-member usage read model (spec 15.38, USG-001 to USG-003).
 *
 * Reads the SAME `usage_meters` rows the limits read (one row per limit, window and member; the workspace
 * total is the row with an empty member id), so the view cannot disagree with the wall it explains. It adds
 * no counters and no table. A read by someone who sees every row writes an audit entry in the same
 * transaction as the read (USG-003 rule 3); a member reading their own row writes none.
 */
import { and, eq } from 'drizzle-orm'
import {
  MEMBER_USAGE_COLUMNS,
  MEMBER_USAGE_VIEW_ALL_CAPABILITY,
  buildMemberUsageView,
  periodReadable,
  type MemberUsageMember,
  type MemberUsageView,
} from '@learning-hub/core/admin/member-usage'
import { getMeter, windowFor, type MeterWindow } from '@learning-hub/core/usage'
import { roleCan } from '@learning-hub/core/workspace'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { usageMeters, workspaceAuditLog, workspaceMembers } from '../schema'
import { withTransaction } from '../transaction'

export function readMemberUsage(
  input: {
    workspaceId: string
    viewerId: string
    timeZone?: string
    /** Optional past period: the instant inside the period to show. Defaults to now. */
    at?: string
    exported?: boolean
  },
  opts: { db?: LearningHubDB; now?: string } = {},
): MemberUsageView {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const at = input.at ?? now
  const timeZone = input.timeZone ?? 'UTC'
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const rows = t
      .select()
      .from(workspaceMembers)
      .where(eq(workspaceMembers.workspaceId, input.workspaceId))
      .all()
    const viewer = rows.find((m) => m.id === input.viewerId)
    if (!viewer || viewer.state !== 'active' || viewer.removedAt) {
      throw new ValidationError('not a member of this workspace')
    }
    const viewerCanSeeAll = roleCan(
      { baseRole: viewer.role as never },
      MEMBER_USAGE_VIEW_ALL_CAPABILITY as never,
    )
    const windows = new Map<string, MeterWindow>()
    for (const key of MEMBER_USAGE_COLUMNS) {
      const spec = getMeter(key)!
      const w = windowFor({ kind: spec.window, rollingDays: spec.rollingDays }, timeZone, at)
      if (!periodReadable(w.start, now) && spec.window !== 'level') {
        throw new ValidationError('that period is past the retention window')
      }
      windows.set(key, w)
    }
    const memberValues = new Map<string, number>()
    const totals = new Map<string, number>()
    for (const key of MEMBER_USAGE_COLUMNS) {
      const w = windows.get(key)!
      const stored = t
        .select()
        .from(usageMeters)
        .where(
          and(
            eq(usageMeters.workspaceId, input.workspaceId),
            eq(usageMeters.limitKey, key),
            eq(usageMeters.windowStart, w.start),
          ),
        )
        .all()
      for (const row of stored) {
        if (row.memberId === '') totals.set(key, row.value)
        else memberValues.set(`${key}:${row.memberId}`, row.value)
      }
    }
    const members: MemberUsageMember[] = rows
      .filter((m) => m.state !== 'invited')
      .sort(
        (a, b) => (a.joinedAt ?? '').localeCompare(b.joinedAt ?? '') || a.id.localeCompare(b.id),
      )
      .map((m) => ({
        id: m.id,
        displayName: m.displayName,
        email: m.email,
        role: m.role,
        departed: m.removedAt !== null,
      }))
    const view = buildMemberUsageView({
      workspaceId: input.workspaceId,
      viewerId: input.viewerId,
      viewerCanSeeAll,
      members,
      memberValues,
      totals,
      windows,
      computedAt: now,
    })
    if (viewerCanSeeAll) {
      t.insert(workspaceAuditLog)
        .values({
          workspaceId: input.workspaceId,
          actor: input.viewerId,
          action: input.exported ? 'usage.members.exported' : 'usage.members.read',
          target: input.workspaceId,
          oldValue: null,
          newValue: {
            periodStart: view.periods.map((p) => p.start)[0] ?? null,
            rows: view.rows.length,
          },
          at: now,
        })
        .run()
    }
    return view
  }, db)
}
