import { describe, expect, it } from 'vitest'
import {
  SNAPSHOT_CADENCE_TEXT,
  SNAPSHOT_EXCLUDED_NOTE,
  SNAPSHOT_KEEP_COUNT,
  SNAPSHOT_TABLES,
  snapshotRow,
  workspaceDeletedSnapshots,
  type Snapshot,
} from '../src/admin/snapshots'

const good: Snapshot = {
  id: 's1',
  takenAt: '2026-06-01T00:00:00Z',
  bytes: 1000,
  outcome: 'succeeded',
  failureReason: null,
}

const failed: Snapshot = {
  id: 's2',
  takenAt: '2026-06-01T06:00:00Z',
  bytes: null,
  outcome: 'failed',
  failureReason: 'storage unavailable',
}

describe('workspace restore points (WRS-001)', () => {
  it('shows the newest good snapshot with its age and the stated cadence', () => {
    const row = snapshotRow([good], '2026-06-01T09:00:00Z')
    expect(row.newestAt).toBe('2026-06-01T00:00:00Z')
    expect(row.newestAgeHours).toBe(9)
    expect(row.cadence).toBe(SNAPSHOT_CADENCE_TEXT)
    expect(row.keepCount).toBe(SNAPSHOT_KEEP_COUNT)
    expect(row.downloadable).toBe(false)
    expect(row.note).toContain('would undo everything written after')
  })

  it('shows a failure plainly while the older snapshot stays available', () => {
    const row = snapshotRow([good, failed], '2026-06-01T07:00:00Z')
    expect(row.failed).toEqual({ at: '2026-06-01T06:00:00Z', reason: 'storage unavailable' })
    expect(row.newestAt).toBe('2026-06-01T00:00:00Z')
    expect(row.note).toContain('The last snapshot failed')
    expect(row.note).toContain('is still available')
  })

  it('says so when there is nothing to snapshot instead of inventing a time', () => {
    const row = snapshotRow([], '2026-06-01T07:00:00Z')
    expect(row.newestAt).toBeNull()
    expect(row.newestAgeHours).toBeNull()
    expect(row.note).toContain('no content to snapshot')
  })

  it('keeps snapshots to content tables and out of reach', () => {
    expect(SNAPSHOT_TABLES).toContain('notes')
    expect(SNAPSHOT_TABLES).not.toContain('members')
    expect(SNAPSHOT_EXCLUDED_NOTE).toContain('export is the only way data leaves')
  })

  it('records how many snapshots a workspace deletion dropped', () => {
    expect(workspaceDeletedSnapshots(7)).toEqual({
      dropped: 7,
      audit: { action: 'workspace.snapshots.dropped', dropped: 7 },
    })
  })
})
