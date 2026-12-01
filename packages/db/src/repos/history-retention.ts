/**
 * Workspace page history retention (spec 12 HIS-022): the stored limits, what a change would delete,
 * storage use, and the sweep that applies a policy to every page. The rules are pure and live in
 * `@learning-hub/core/history/retention`; per-page storage is in `repos/page-history.ts`.
 */
import { eq, inArray } from 'drizzle-orm'
import {
  DEFAULT_RETENTION_POLICY,
  RETENTION_CHOICES,
  isLowering,
  normalizeRetentionPolicy,
  planRetention,
  type RetentionPolicy,
} from '@learning-hub/core/history/index'
import { getDb, type LearningHubDB } from '../index'
import {
  historyPurges,
  noteSystemSettings,
  pageSnapshots,
  pageWorkspaces,
  workspacePages,
} from '../schema'
import { withTransaction } from '../transaction'
import { getHistoryPolicy, sweepPageHistory } from './page-history'

export class HistorySettingsError extends Error {
  constructor(
    readonly code: 'workspace_not_found' | 'confirmation_required' | 'invalid_policy',
    message: string,
  ) {
    super(message)
    this.name = 'HistorySettingsError'
  }
}

function assertWorkspace(handle: LearningHubDB, workspaceId: string) {
  const ws = handle.select().from(pageWorkspaces).where(eq(pageWorkspaces.id, workspaceId)).get()
  if (!ws) throw new HistorySettingsError('workspace_not_found', 'Workspace is unavailable')
}

function workspaceRows(handle: LearningHubDB, workspaceId: string) {
  const pageIds = handle
    .select({ id: workspacePages.id })
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
    .map((p) => p.id)
  if (pageIds.length === 0) return []
  const rows: (typeof pageSnapshots.$inferSelect)[] = []
  // Chunked so a large workspace never exceeds SQLite's variable limit.
  for (let i = 0; i < pageIds.length; i += 500)
    rows.push(
      ...handle
        .select()
        .from(pageSnapshots)
        .where(inArray(pageSnapshots.pageId, pageIds.slice(i, i + 500)))
        .all(),
    )
  return rows
}

function plan(
  rows: ReturnType<typeof workspaceRows>,
  now: number,
  policy: RetentionPolicy,
): { versions: number; bytes: number; byPage: Map<string, number[]> } {
  const byPage = new Map<string, typeof rows>()
  for (const row of rows) byPage.set(row.pageId, [...(byPage.get(row.pageId) ?? []), row])
  let versions = 0
  let bytes = 0
  const doomedByPage = new Map<string, number[]>()
  for (const [pageId, list] of byPage) {
    const remove = planRetention(
      list.map((r) => ({
        version: r.version,
        createdAt: r.createdAt,
        pinned: r.pinned === 1,
        reason: r.reason,
      })),
      now,
      policy,
    )
    if (remove.length === 0) continue
    doomedByPage.set(pageId, remove)
    versions += remove.length
    bytes += list.filter((r) => remove.includes(r.version)).reduce((n, r) => n + r.bytes, 0)
  }
  return { versions, bytes, byPage: doomedByPage }
}

/** Stored bytes per page and for the whole workspace, so the panel and settings can show them. */
export function getHistoryUsage(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): {
  totalBytes: number
  totalVersions: number
  pages: { pageId: string; bytes: number; versions: number }[]
} {
  assertWorkspace(db, workspaceId)
  const per = new Map<string, { bytes: number; versions: number }>()
  for (const row of workspaceRows(db, workspaceId)) {
    const cur = per.get(row.pageId) ?? { bytes: 0, versions: 0 }
    per.set(row.pageId, { bytes: cur.bytes + row.bytes, versions: cur.versions + 1 })
  }
  const pages = [...per].map(([pageId, v]) => ({ pageId, ...v }))
  return {
    totalBytes: pages.reduce((n, p) => n + p.bytes, 0),
    totalVersions: pages.reduce((n, p) => n + p.versions, 0),
    pages,
  }
}

export interface HistorySettingsView {
  policy: RetentionPolicy
  usage: { totalBytes: number; totalVersions: number }
  /** Per choice: the bytes the stored history would take if that choice were applied now. */
  costs: { maxAgeDays: number | null; bytes: number; versions: number }[]
  /** The last purge, if any, so the settings row can say what the sweep freed. */
  lastPurge: { removedCount: number; bytesFreed: number; createdAt: number } | null
}

export function getHistorySettings(
  workspaceId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): HistorySettingsView {
  assertWorkspace(db, workspaceId)
  const policy = getHistoryPolicy(db, workspaceId)
  const rows = workspaceRows(db, workspaceId)
  const total = rows.reduce((n, r) => n + r.bytes, 0)
  const costs = RETENTION_CHOICES.map((days) => {
    const p = plan(rows, now, { ...policy, maxAgeDays: days })
    return { maxAgeDays: days, bytes: total - p.bytes, versions: rows.length - p.versions }
  })
  const last = db
    .select()
    .from(historyPurges)
    .where(eq(historyPurges.workspaceId, workspaceId))
    .all()
    .sort((a, b) => b.createdAt - a.createdAt)[0]
  return {
    policy,
    usage: { totalBytes: total, totalVersions: rows.length },
    costs,
    lastPurge: last
      ? { removedCount: last.removedCount, bytesFreed: last.bytesFreed, createdAt: last.createdAt }
      : null,
  }
}

export interface HistorySettingsResult {
  policy: RetentionPolicy
  applied: boolean
  /** What the new policy deletes at once. A lowering is refused with this count until confirmed. */
  wouldDelete: { versions: number; bytes: number }
  freed: { versions: number; bytes: number }
}

/**
 * Change the workspace's history limits. A change that would delete versions does nothing until
 * `confirm` is true (HIS-022 rule 5); the refusal carries the count. A confirmed change stores the
 * policy and sweeps every page in one transaction, logging each purge.
 */
export function setHistorySettings(
  workspaceId: string,
  patch: { maxAgeDays?: number | null; maxVersions?: number },
  opts: { confirm?: boolean; now?: number; db?: LearningHubDB } = {},
): HistorySettingsResult {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  assertWorkspace(db, workspaceId)
  const current = getHistoryPolicy(db, workspaceId)
  const next = normalizeRetentionPolicy({
    maxAgeDays: patch.maxAgeDays === undefined ? current.maxAgeDays : patch.maxAgeDays,
    maxVersions: patch.maxVersions === undefined ? current.maxVersions : patch.maxVersions,
  })
  if (patch.maxAgeDays !== undefined && patch.maxAgeDays !== next.maxAgeDays)
    throw new HistorySettingsError(
      'invalid_policy',
      'Retention must be 30, 90, 365 days or forever',
    )
  if (patch.maxVersions !== undefined && patch.maxVersions !== next.maxVersions)
    throw new HistorySettingsError('invalid_policy', 'Versions per page must be 10 to 1000')
  const preview = plan(workspaceRows(db, workspaceId), now, next)
  const wouldDelete = { versions: preview.versions, bytes: preview.bytes }
  if (isLowering(current, next) && preview.versions > 0 && !opts.confirm)
    return { policy: current, applied: false, wouldDelete, freed: { versions: 0, bytes: 0 } }
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const stored = {
      historyRetentionDays: next.maxAgeDays === null ? 0 : next.maxAgeDays,
      historyMaxVersions: next.maxVersions,
    }
    handle
      .insert(noteSystemSettings)
      .values({ workspaceId, tagsIndexedAt: null, updatedAt: now, ...stored })
      .onConflictDoUpdate({
        target: noteSystemSettings.workspaceId,
        set: { updatedAt: now, ...stored },
      })
      .run()
    const freed = { versions: 0, bytes: 0 }
    for (const pageId of preview.byPage.keys()) {
      const r = sweepPageHistory(handle, pageId, now, next, 'settings')
      freed.versions += r.removed
      freed.bytes += r.bytesFreed
    }
    return { policy: next, applied: true, wouldDelete, freed }
  }, db)
}

export { DEFAULT_RETENTION_POLICY }
