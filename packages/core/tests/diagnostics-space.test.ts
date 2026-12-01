import { describe, expect, it } from 'vitest'

import {
  BACKUPS_KEPT,
  BACKUP_SIZE_LIMIT_BYTES,
  backupDecision,
  estimateBackupBytes,
  filesAfterFailedWrite,
  rotateBackups,
} from '../src/diagnostics/space'
import { familyTotals } from '../src/diagnostics/size'

describe('REL-2103 a backup that grows with the database', () => {
  it('states the size from measured tables only', () => {
    const totals = familyTotals([
      { table: 'cards', family: 'cards-and-notes', bytes: 2000 },
      { table: 'notes', family: 'cards-and-notes', rows: 5 },
    ])
    const estimate = estimateBackupBytes(totals)
    expect(estimate).toMatchObject({ estimatedBytes: 2000, measured: true })
    expect(estimateBackupBytes(familyTotals([{ table: 'x', family: 'rest', rows: 3 }]))).toEqual({
      estimatedBytes: null,
      measured: false,
    })
  })

  it('refuses a backup over the limit with the measured size shown', () => {
    const decision = backupDecision({
      estimate: { estimatedBytes: BACKUP_SIZE_LIMIT_BYTES + 1, measured: true },
      availableBytes: 10 * BACKUP_SIZE_LIMIT_BYTES,
    })
    expect(decision.verdict).toBe('refuse-too-large')
    expect(decision.shownBytes).toBe(BACKUP_SIZE_LIMIT_BYTES + 1)
  })

  it('refuses a backup the device has no room for, and refuses an unmeasured one', () => {
    expect(
      backupDecision({ estimate: { estimatedBytes: 1000, measured: true }, availableBytes: 999 })
        .verdict,
    ).toBe('refuse-no-space')
    expect(
      backupDecision({ estimate: { estimatedBytes: null, measured: false }, availableBytes: 1e12 })
        .verdict,
    ).toBe('refuse-unmeasured')
  })

  it('writes when the size fits and the space is there', () => {
    expect(
      backupDecision({ estimate: { estimatedBytes: 1000, measured: true }, availableBytes: 5000 })
        .verdict,
    ).toBe('write')
  })

  it('keeps only the stated number of backups, newest first', () => {
    expect(BACKUPS_KEPT).toBe(3)
    let files: readonly string[] = []
    for (const name of ['a.json', 'b.json', 'c.json', 'd.json']) files = rotateBackups(files, name)
    expect(files).toEqual(['d.json', 'c.json', 'b.json'])
  })

  it('leaves no partial file behind after a failed write', () => {
    const before = ['a.json', 'b.json']
    const after = filesAfterFailedWrite([...before, 'c.json.part'], 'c.json.part')
    expect(after.files).toEqual(before)
    expect(after.removedPartial).toBe(true)
  })
})
