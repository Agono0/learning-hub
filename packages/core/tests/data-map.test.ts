import { describe, expect, it } from 'vitest'
import {
  DATA_CATEGORIES,
  READING_FIELDS,
  afterDelete,
  dataMap,
  type DataField,
} from '../src/reading/data-map'

describe('reading item data map (RDX-001)', () => {
  it('the list is generated from the model, every category present', () => {
    const rows = dataMap({})
    expect(rows.map((r) => r.category)).toEqual([...DATA_CATEGORIES])
    expect(rows.every((r) => r.sizeBytes === 0)).toBe(true)
    expect(rows.find((r) => r.category === 'annotations')?.fields).toContain('highlights.quote')
  })

  it('a field added to the model appears on the page without a second list', () => {
    const added: DataField = {
      table: 'reading_stats',
      column: 'streak_days',
      category: 'statistics',
    }
    const rows = dataMap({ statistics: 10 }, [...READING_FIELDS, added])
    expect(rows.find((r) => r.category === 'statistics')?.fields).toContain(
      'reading_stats.streak_days',
    )
  })

  it('every category carries its own consequence, and the file is not deletable alone', () => {
    const rows = dataMap({})
    expect(rows.every((r) => r.consequenceKey.startsWith('l6.data.consequence.'))).toBe(true)
    expect(rows.find((r) => r.category === 'file')?.deletable).toBe(false)
    expect(rows.find((r) => r.category === 'statistics')?.deletable).toBe(true)
  })

  it('deleting extracted text stops search and says so', () => {
    const result = afterDelete('extractedText')
    expect(result.searchCovers).toBe(false)
    expect(result.noteKey).toBe('l6.data.note.searchStopped')
    expect(result.kept).toContain('file')
  })

  it('statistics can be deleted alone and the rest stays', () => {
    const result = afterDelete('statistics')
    expect(result.searchCovers).toBe(true)
    expect(result.kept).toContain('annotations')
    expect(result.kept).not.toContain('statistics')
  })
})
