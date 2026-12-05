import { describe, expect, it } from 'vitest'
import {
  RESTORE_OUT_OF_SCOPE,
  RESTORE_READ_ONLY_BANNER,
  blastRadius,
  restoreWorkspace,
  snapshotsAfterRestore,
} from '../src/admin/restore'

describe('restoring a workspace to a snapshot (WRS-002 and WRS-003)', () => {
  it('states the blast radius in numbers before anything happens', () => {
    const radius = blastRadius({
      snapshotAt: '2026-06-01T00:00:00Z',
      createdSince: 12,
      editedSince: 4,
      deletedSince: 2,
    })
    expect(radius.summary.join(' ')).toContain('12 items created since then will be removed')
    expect(radius.summary.join(' ')).toContain('4 items edited since then')
    expect(radius.summary.join(' ')).toContain('2 items deleted since then will come back')
    expect(radius.summary.join(' ')).toContain(RESTORE_OUT_OF_SCOPE)
  })

  it('restores nothing when the workspace name is not typed exactly', () => {
    const result = restoreWorkspace({
      actorId: 'u1',
      workspaceName: 'Atlas Study',
      typedName: 'atlas study',
      snapshotAt: '2026-06-01T00:00:00Z',
      beforeCount: 100,
      transactionSucceeded: true,
      afterCount: 90,
    })
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected a refusal')
    expect(result.workspaceUnchanged).toBe(true)
    expect(result.reason).toContain('nothing was restored')
  })

  it('leaves the workspace as it was when the transaction fails', () => {
    const result = restoreWorkspace({
      actorId: 'u1',
      workspaceName: 'Atlas Study',
      typedName: 'Atlas Study',
      snapshotAt: '2026-06-01T00:00:00Z',
      beforeCount: 100,
      transactionSucceeded: false,
      afterCount: 100,
    })
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected a refusal')
    expect(result.reason).toContain('exactly as it was')
  })

  it('records who restored, to which snapshot, and the before and after counts', () => {
    const result = restoreWorkspace({
      actorId: 'u1',
      workspaceName: 'Atlas Study',
      typedName: 'Atlas Study',
      snapshotAt: '2026-06-01T00:00:00Z',
      beforeCount: 100,
      transactionSucceeded: true,
      afterCount: 90,
    })
    if (!result.ok) throw new Error(result.reason)
    expect(result.audit).toEqual({
      action: 'workspace.restored',
      actorId: 'u1',
      snapshotAt: '2026-06-01T00:00:00Z',
      before: 100,
      after: 90,
    })
    expect(result.memberBanner).toContain('restored this workspace')
    expect(result.readOnlyDuringRun).toBe(true)
    expect(RESTORE_READ_ONLY_BANNER).toContain('read-only')
  })

  it('keeps newer snapshots so a restore can be rolled forward', () => {
    const after = snapshotsAfterRestore(
      [
        { id: 's1', takenAt: '2026-06-01T00:00:00Z' },
        { id: 's2', takenAt: '2026-06-02T00:00:00Z' },
      ],
      '2026-06-01T00:00:00Z',
    )
    expect(after.kept).toBe(2)
    expect(after.note).toContain('roll forward again')
    expect(
      snapshotsAfterRestore([{ id: 's1', takenAt: '2026-06-01T00:00:00Z' }], '2026-06-01T00:00:00Z')
        .note,
    ).toContain('cannot be rolled forward')
  })
})
