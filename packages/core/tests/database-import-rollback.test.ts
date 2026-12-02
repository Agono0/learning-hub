/** DBS-314 window and edit rules with a fake clock, and DBS-305 paste analysis. */
import { describe, expect, it } from 'vitest'
import {
  analyzePaste,
  editedImportRows,
  PASTE_ROW_LIMIT,
  ROLLBACK_WINDOW_MS,
  rollbackStatus,
} from '../src/databases/index'

describe('rollback window', () => {
  const run = { createdAt: 1_000, stamp: 1_000, rolledBackAt: null }
  it('is available for 7 days, then expired', () => {
    expect(rollbackStatus(run, 1_000 + ROLLBACK_WINDOW_MS)).toBe('available')
    expect(rollbackStatus(run, 1_001 + ROLLBACK_WINDOW_MS)).toBe('expired')
  })
  it('reports an undone run as rolled back', () => {
    expect(rollbackStatus({ ...run, rolledBackAt: 5 }, 10)).toBe('rolled_back')
  })
  it('lists only live rows edited after the stamp', () => {
    expect(
      editedImportRows(run, [
        { id: 'a', updatedAt: 1_000, deletedAt: null },
        { id: 'b', updatedAt: 1_001, deletedAt: null },
        { id: 'c', updatedAt: 2_000, deletedAt: 3 },
      ]),
    ).toEqual(['b'])
  })
})

describe('paste analysis', () => {
  it('reads a spreadsheet range with quotes and Arabic', () => {
    const a = analyzePaste('الاسم\tالعمر\n"أ\tب"\t5\n')
    expect(a).toMatchObject({ isTable: true, rows: 2, columns: 2, tooLarge: false, csv: '' })
  })
  it('switches to a CSV file above the row limit', () => {
    const text = Array.from({ length: PASTE_ROW_LIMIT + 1 }, (_, i) => `r${i}\tx,y`).join('\n')
    const a = analyzePaste(text)
    expect(a.tooLarge).toBe(true)
    expect(a.csv.startsWith('\uFEFF')).toBe(true)
    expect(a.csv).toContain('r0,"x,y"')
    expect(analyzePaste(text.split('\n').slice(0, PASTE_ROW_LIMIT).join('\n')).tooLarge).toBe(false)
  })
  it('does not call one plain word a table', () => {
    expect(analyzePaste('hello').isTable).toBe(false)
  })
})

describe('rollback window precedence', () => {
  it('stays rolled back once the window has passed', () => {
    const run = { createdAt: 1_000, stamp: 1_000, rolledBackAt: 5 }
    expect(rollbackStatus(run, 1_000 + ROLLBACK_WINDOW_MS * 10)).toBe('rolled_back')
  })
  it('measures the window from createdAt, not from the row stamp', () => {
    const run = { createdAt: 1_000, stamp: 5_000, rolledBackAt: null }
    expect(rollbackStatus(run, 1_000 + ROLLBACK_WINDOW_MS)).toBe('available')
    expect(rollbackStatus(run, 1_001 + ROLLBACK_WINDOW_MS)).toBe('expired')
  })
})
