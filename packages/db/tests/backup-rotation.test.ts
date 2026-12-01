/**
 * On-device backup rotation (spec 27 ENC-057) with a fake clock and fake files: the 24 hour guard, three
 * files kept, a failed backup deleted alone, the 500 MiB cap dropping the oldest first, and the plain
 * warning shown once.
 */
import { describe, expect, it } from 'vitest'
import {
  ROTATION_INTERVAL_MS,
  ROTATION_KEEP,
  ROTATION_MAX_BYTES,
  afterVerification,
  isBackupDue,
  planBackupRotation,
  shouldWarnPlain,
  type BackupFileInfo,
} from '../src/backup-rotation'

const DAY = ROTATION_INTERVAL_MS
const MIB = 1024 * 1024
const file = (name: string, day: number, bytes = MIB): BackupFileInfo => ({
  name,
  createdAt: day * DAY,
  bytes,
})

describe('daily cadence (rule 1)', () => {
  it('is due with no files and when the newest is 24 hours old or older', () => {
    expect(isBackupDue([], 0)).toBe(true)
    expect(isBackupDue([file('a', 1)], 1 * DAY + DAY - 1)).toBe(false)
    expect(isBackupDue([file('a', 1)], 1 * DAY + DAY)).toBe(true)
  })

  it('looks at the newest file, not the first one listed', () => {
    expect(isBackupDue([file('old', 1), file('new', 5)], 5 * DAY + 1000)).toBe(false)
  })
})

describe('keeping three (rule 2)', () => {
  it('deletes the fourth oldest after the new file exists', () => {
    const files = [file('d1', 1), file('d2', 2), file('d3', 3), file('d4', 4)]
    const plan = planBackupRotation(files, 'd4')
    expect(ROTATION_KEEP).toBe(3)
    expect(plan.keep).toEqual(['d4', 'd3', 'd2'])
    expect(plan.delete).toEqual(['d1'])
    expect(plan.droppedForSize).toEqual([])
  })

  it('deletes nothing while there are three or fewer', () => {
    const plan = planBackupRotation([file('d1', 1), file('d2', 2)], 'd2')
    expect(plan.delete).toEqual([])
    expect(plan.keep).toEqual(['d2', 'd1'])
  })

  it('four days of starts in a fixture end with the last three', () => {
    let files: BackupFileInfo[] = []
    for (let day = 1; day <= 4; day++) {
      expect(isBackupDue(files, day * DAY)).toBe(true)
      files = [...files, file(`d${day}`, day)]
      const plan = planBackupRotation(files, `d${day}`)
      files = files.filter((f) => !plan.delete.includes(f.name))
    }
    expect(files.map((f) => f.name).sort()).toEqual(['d2', 'd3', 'd4'])
  })
})

describe('a failed verification (rule 3)', () => {
  it('deletes only the new file and keeps every previous one', () => {
    const files = [file('d1', 1), file('d2', 2), file('d3', 3), file('bad', 4)]
    const plan = afterVerification(files, 'bad', { ok: false })
    expect(plan.delete).toEqual(['bad'])
    expect(plan.keep).toEqual(['d3', 'd2', 'd1'])
  })

  it('rotates normally when verification passed', () => {
    const files = [file('d1', 1), file('d2', 2), file('d3', 3), file('d4', 4)]
    expect(afterVerification(files, 'd4', { ok: true }).delete).toEqual(['d1'])
  })
})

describe('the size cap (rule 4)', () => {
  it('drops the oldest first and says it was for size', () => {
    const big = 200 * MIB
    const files = [file('d1', 1, big), file('d2', 2, big), file('d3', 3, big)]
    const plan = planBackupRotation(files, 'd3')
    expect(ROTATION_MAX_BYTES).toBe(500 * MIB)
    expect(plan.keep).toEqual(['d3', 'd2'])
    expect(plan.delete).toEqual(['d1'])
    expect(plan.droppedForSize).toEqual(['d1'])
  })

  it('never deletes the new file for size, even when it alone is over the cap', () => {
    const files = [file('d1', 1), file('d2', 2), file('huge', 3, 600 * MIB)]
    const plan = planBackupRotation(files, 'huge')
    expect(plan.keep).toEqual(['huge'])
    expect(plan.delete.sort()).toEqual(['d1', 'd2'])
    expect(plan.droppedForSize.sort()).toEqual(['d1', 'd2'])
  })

  it('accepts a smaller cap and count for tests and settings', () => {
    const files = [file('d1', 1, 10), file('d2', 2, 10), file('d3', 3, 10)]
    expect(planBackupRotation(files, 'd3', { keep: 2 }).delete).toEqual(['d1'])
    expect(planBackupRotation(files, 'd3', { maxBytes: 15 }).keep).toEqual(['d3'])
  })
})

describe('the plain warning (rule 5)', () => {
  it('shows once, only when no passphrase is set', () => {
    expect(shouldWarnPlain(false, false)).toBe(true)
    expect(shouldWarnPlain(false, true)).toBe(false)
    expect(shouldWarnPlain(true, false)).toBe(false)
  })
})
