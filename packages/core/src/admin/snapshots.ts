/**
 * Workspace restore points (WRS-001, spec 15.22).
 *
 * An automatic snapshot per workspace, with its age always visible, because an
 * owner should know how much work a restore would undo before starting one.
 *
 * The rules this module holds:
 *
 * - The cadence and the keep count are stated and the row shows the newest
 *   snapshot's exact timestamp (rule 1).
 * - A snapshot captures content tables only, in one transaction (rule 2), and is
 *   never downloadable: the export route stays the only way data leaves (rule 3).
 * - A failed write is recorded with its reason, the previous snapshot stays, and
 *   the row shows the failure instead of a healthy-looking stale timestamp
 *   (rule 4).
 * - Snapshots are dropped with the workspace, and the audit row says how many
 *   (rule 5). A workspace with nothing to snapshot says so rather than showing a
 *   fabricated timestamp (rule 6).
 */

export const SNAPSHOT_CADENCE_TEXT = 'A snapshot is taken every 6 hours.'
export const SNAPSHOT_KEEP_COUNT = 12

export interface Snapshot {
  id: string
  takenAt: string
  bytes: number | null
  outcome: 'succeeded' | 'failed'
  failureReason: string | null
}

export interface SnapshotRow {
  newestAt: string | null
  newestAgeHours: number | null
  keepCount: number
  cadence: string
  note: string
  failed: { at: string; reason: string } | null
  downloadable: false
}

/** WRS-001 rules 1, 3, 4 and 6: the settings row. */
export function snapshotRow(snapshots: readonly Snapshot[], nowIso: string): SnapshotRow {
  const sorted = [...snapshots].sort((a, b) =>
    a.takenAt < b.takenAt ? 1 : a.takenAt > b.takenAt ? -1 : 0,
  )
  const newestGood = sorted.find((s) => s.outcome === 'succeeded') ?? null
  const newestFailed = sorted.find((s) => s.outcome === 'failed') ?? null
  const newestAt = newestGood ? newestGood.takenAt : null
  const newestAgeHours = newestAt
    ? Math.floor((Date.parse(nowIso) - Date.parse(newestAt)) / 3_600_000)
    : null
  let note: string
  if (!newestAt) {
    note = 'This workspace has no content to snapshot yet, so there is no restore point.'
  } else if (newestFailed && (!newestGood || newestFailed.takenAt > newestGood.takenAt)) {
    note = `The last snapshot failed at ${newestFailed.takenAt}. The previous one from ${newestAt} is still available.`
  } else {
    note = `Restoring this point would undo everything written after ${newestAt}.`
  }
  return {
    newestAt,
    newestAgeHours,
    keepCount: SNAPSHOT_KEEP_COUNT,
    cadence: SNAPSHOT_CADENCE_TEXT,
    note,
    failed: newestFailed
      ? { at: newestFailed.takenAt, reason: newestFailed.failureReason ?? 'no reason recorded' }
      : null,
    downloadable: false,
  }
}

/** WRS-001 rule 2: the tables a snapshot may capture, and nothing else. */
export const SNAPSHOT_TABLES = [
  'notes',
  'cards',
  'decks',
  'sites',
  'pages',
  'media',
  'automations',
] as const

export const SNAPSHOT_EXCLUDED_NOTE =
  'A snapshot holds content only. Members, billing and settings are not part of it, and the export is the only way data leaves this workspace.'

/** WRS-001 rule 5: deleting the workspace drops its snapshots and says how many. */
export function workspaceDeletedSnapshots(snapshotCount: number): {
  dropped: number
  audit: { action: 'workspace.snapshots.dropped'; dropped: number }
} {
  return {
    dropped: snapshotCount,
    audit: { action: 'workspace.snapshots.dropped', dropped: snapshotCount },
  }
}
