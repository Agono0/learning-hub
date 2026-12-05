/**
 * The restore-points surface: the row the screen reads, the numbers it shows before a restore, and
 * the gate that runs before anything is written.
 *
 * The rules are pinned in `admin-restore` and `admin-snapshots`. What is pinned here is the sequence
 * the screen performs: read the row, show the blast radius of the newest point, require the typed
 * name, and only then report an audit row and a banner.
 */
import { describe, expect, it } from 'vitest'
import { blastRadius, restoreWorkspace, snapshotsAfterRestore } from '../src/admin/restore'
import {
  SNAPSHOT_KEEP_COUNT,
  SNAPSHOT_TABLES,
  snapshotRow,
  type Snapshot,
} from '../src/admin/snapshots'

const points: Snapshot[] = [
  {
    id: 'p1',
    takenAt: '2026-12-01T06:00:00.000Z',
    bytes: 2048,
    outcome: 'succeeded',
    failureReason: null,
  },
  {
    id: 'p2',
    takenAt: '2026-12-02T06:00:00.000Z',
    bytes: 4096,
    outcome: 'succeeded',
    failureReason: null,
  },
]

describe('the restore points section', () => {
  it('says there is nothing to go back to before a point exists', () => {
    const row = snapshotRow([], '2026-12-03T09:00:00.000Z')
    expect(row.newestAt).toBeNull()
    expect(row.note).toContain('no restore point')
    expect(row.downloadable).toBe(false)
  })

  it('shows the newest point with its age, and names the tables a point holds', () => {
    const row = snapshotRow(points, '2026-12-03T09:00:00.000Z')
    expect(row.newestAt).toBe('2026-12-02T06:00:00.000Z')
    expect(row.newestAgeHours).toBe(27)
    expect(row.keepCount).toBe(SNAPSHOT_KEEP_COUNT)
    expect(row.note).toContain('2026-12-02T06:00:00.000Z')
    expect(SNAPSHOT_TABLES).toContain('pages')
  })

  it('keeps the previous point and shows the failure when the last run failed', () => {
    const failed: Snapshot[] = [
      ...points,
      {
        id: 'p3',
        takenAt: '2026-12-03T06:00:00.000Z',
        bytes: null,
        outcome: 'failed',
        failureReason: 'disk full',
      },
    ]
    const row = snapshotRow(failed, '2026-12-03T09:00:00.000Z')
    expect(row.newestAt).toBe('2026-12-02T06:00:00.000Z')
    expect(row.failed).toEqual({ at: '2026-12-03T06:00:00.000Z', reason: 'disk full' })
    expect(row.note).toContain('failed')
  })

  it('states the blast radius in numbers, and says a restore touches content only', () => {
    const radius = blastRadius({
      snapshotAt: '2026-12-02T06:00:00.000Z',
      createdSince: 3,
      editedSince: 0,
      deletedSince: 0,
    })
    expect(radius.summary.join(' ')).toContain('3 items created since then will be removed')
    expect(radius.summary.join(' ')).toContain(
      'never touches billing, members, settings or exports',
    )
  })

  it('restores nothing when the typed name does not match, and says the workspace is unchanged', () => {
    const refused = restoreWorkspace({
      actorId: 'm-owner',
      workspaceName: 'Study group',
      typedName: 'study group',
      snapshotAt: '2026-12-02T06:00:00.000Z',
      beforeCount: 10,
      transactionSucceeded: true,
      afterCount: 12,
    })
    expect(refused.ok).toBe(false)
    if (refused.ok) return
    expect(refused.workspaceUnchanged).toBe(true)
    expect(refused.reason).toContain('not typed exactly')
  })

  it('reports the audit row and the banner after a restore that ran', () => {
    const done = restoreWorkspace({
      actorId: 'm-owner',
      workspaceName: 'Study group',
      typedName: 'Study group',
      snapshotAt: '2026-12-02T06:00:00.000Z',
      beforeCount: 10,
      transactionSucceeded: true,
      afterCount: 12,
    })
    expect(done.ok).toBe(true)
    if (!done.ok) return
    expect(done.audit).toEqual({
      action: 'workspace.restored',
      actorId: 'm-owner',
      snapshotAt: '2026-12-02T06:00:00.000Z',
      before: 10,
      after: 12,
    })
    expect(done.memberBanner).toContain('2026-12-02T06:00:00.000Z')
    expect(done.readOnlyDuringRun).toBe(true)
    const kept = snapshotsAfterRestore(
      points.map((point) => ({ id: point.id, takenAt: point.takenAt })),
      '2026-12-01T06:00:00.000Z',
    )
    expect(kept.kept).toBe(2)
    expect(kept.note).toContain('1 newer snapshots')
  })
})
