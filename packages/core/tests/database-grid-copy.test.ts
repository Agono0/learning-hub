import { describe, expect, it } from 'vitest'
import {
  gridCopyTsv,
  tsvField,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
} from '../src/databases/index'

/**
 * DBS-330: cells out of the grid as TSV. Values keep their stored meaning, the
 * order follows the view, and a field is quoted only when it has to be.
 */

const property = (
  id: string,
  name: string,
  type: DatabaseProperty['type'],
  config: DatabaseProperty['config'] = {},
): DatabaseProperty => ({ id, name, type, config, position: 'V', deletedAt: null })

const title = property('00000000000000000000000001', 'Name', 'title')
const count = property('00000000000000000000000002', 'Count', 'number')
const when = property('00000000000000000000000003', 'When', 'date')
const done = property('00000000000000000000000004', 'Done', 'checkbox')
const stage = property('00000000000000000000000005', 'Stage', 'select', {
  options: [{ id: 'a', label: 'Reading', color: 'blue' }],
})
const notes = property('00000000000000000000000006', 'Notes', 'text')

const row = (id: string, values: Record<string, CellValue>, title = ''): DatabaseRow => ({
  id,
  pageId: id,
  title,
  values,
  position: 'V',
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
})

const properties = [title, count, when, done, stage, notes]

describe('grid copy', () => {
  it('copies a cell with its stored meaning, not its label', () => {
    const r = row(
      'r1',
      {
        '00000000000000000000000002': 42,
        '00000000000000000000000003': { start: '2026-11-29', hasTime: false },
        '00000000000000000000000004': true,
        '00000000000000000000000005': 'a',
        '00000000000000000000000006': 'line',
      },
      'Study plan',
    )
    expect(gridCopyTsv({ rows: [r], properties })).toBe(
      'Study plan\t42\t2026-11-29\ttrue\tReading\tline',
    )
  })

  it('copies a date range as ISO on both ends', () => {
    const r = row('r1', {
      '00000000000000000000000003': { start: '2026-11-29', end: '2026-12-01', hasTime: false },
    })
    expect(gridCopyTsv({ rows: [r], properties: [when] })).toBe('2026-11-29 / 2026-12-01')
  })

  it('leaves an empty cell empty', () => {
    expect(gridCopyTsv({ rows: [row('r1', {})], properties: [title, count] })).toBe('\t')
  })

  it('quotes only the fields that need it', () => {
    expect(tsvField('plain')).toBe('plain')
    expect(tsvField('two\tcells')).toBe('"two\tcells"')
    expect(tsvField('two\nlines')).toBe('"two\nlines"')
    expect(tsvField('say "hi"')).toBe('"say ""hi"""')
  })

  it('writes the property names first when asked', () => {
    const r = row('r1', {}, 'Study plan')
    expect(gridCopyTsv({ rows: [r], properties: [title, count], header: true })).toBe(
      'Name\tCount\nStudy plan\t',
    )
    expect(gridCopyTsv({ rows: [], properties: [title], header: true })).toBe('Name')
    expect(gridCopyTsv({ rows: [], properties: [title] })).toBe('')
  })

  it('keeps the order it was given, row by row and column by column', () => {
    const rows = [row('r2', {}, 'second'), row('r1', {}, 'first')]
    expect(gridCopyTsv({ rows, properties: [title] })).toBe('second\nfirst')
    expect(gridCopyTsv({ rows: [rows[0]!], properties: [count, title] })).toBe('\tsecond')
  })
})
