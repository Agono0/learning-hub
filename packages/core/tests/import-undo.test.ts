import { describe, expect, it } from 'vitest'
import {
  IMPORT_UNDO_DAYS,
  parseImportMarker,
  planImportUndo,
  undoWindowOpen,
} from '../src/capture/import-undo'

const at = (iso: string) => new Date(iso)

describe('import marker', () => {
  it('reads the description the importer writes', () => {
    expect(parseImportMarker('Imported (apkg) on 2026-12-01')).toEqual({
      kind: 'apkg',
      importedOn: '2026-12-01',
    })
  })

  it('refuses an edited, empty or impossible description', () => {
    expect(parseImportMarker('Imported (apkg) on 2026-12-01 and tweaked')).toBeNull()
    expect(parseImportMarker('My biology deck')).toBeNull()
    expect(parseImportMarker(null)).toBeNull()
    expect(parseImportMarker('Imported (apkg) on 2026-02-31')).toBeNull()
    expect(parseImportMarker('Imported (zip) on 2026-12-01')).toBeNull()
  })
})

describe('undo window', () => {
  it('is open through the whole of day 7 and gone from day 8', () => {
    expect(IMPORT_UNDO_DAYS).toBe(7)
    expect(undoWindowOpen('2026-12-01', at('2026-12-01T23:59:00Z'))).toBe(true)
    expect(undoWindowOpen('2026-12-01', at('2026-12-08T23:59:59Z'))).toBe(true)
    expect(undoWindowOpen('2026-12-01', at('2026-12-09T00:00:00Z'))).toBe(false)
  })
})

describe('planImportUndo', () => {
  const description = 'Imported (json) on 2026-12-01'
  const now = at('2026-12-03T10:00:00Z')

  it('offers a plain delete when nothing was reviewed', () => {
    const plan = planImportUndo({ description, reviewedCount: 0, now })
    expect(plan).toMatchObject({ allowed: true, choice: 'delete' })
  })

  it('offers keep-or-delete when some cards have review history', () => {
    const plan = planImportUndo({ description, reviewedCount: 10, now })
    expect(plan).toMatchObject({ allowed: true, choice: 'keep-or-delete' })
  })

  it('refuses a deck that is not an import and one past the window', () => {
    expect(planImportUndo({ description: 'Mine', reviewedCount: 0, now })).toEqual({
      allowed: false,
      reason: 'not-an-import',
    })
    expect(
      planImportUndo({ description, reviewedCount: 0, now: at('2026-12-20T00:00:00Z') }),
    ).toEqual({ allowed: false, reason: 'window-closed' })
  })
})
