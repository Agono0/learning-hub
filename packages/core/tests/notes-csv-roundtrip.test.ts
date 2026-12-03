/**
 * The notes CSV round trip, at the level of the two functions that make it one.
 *
 * `notesToCsv` writes the table and `readNotesCsv` reads it back, so the pair
 * is the contract: a note exported and imported again has the same title, body,
 * folder, status, supertag, timestamps and properties, and none of the import
 * bookkeeping (`source_path`, `import_job_id`, ...) leaks into the file or comes
 * back as a property. The API-level proof, against a real database, lives in
 * `apps/web/tests/notes-transfer-api.test.ts`.
 */
import { describe, expect, it } from 'vitest'
import { NOTES_CSV_COLUMNS, notesToCsv } from '../src/export/csv'
import type { ExportableNote } from '../src/export/markdown'
import { parseCsv } from '../src/import/csv'
import { looksLikeNotesCsv, readNotesCsv } from '../src/import/notes-csv'

const notes: ExportableNote[] = [
  {
    id: 7,
    title: 'Cell biology',
    content: 'Mitochondria, "the powerhouse"\n\n- line two',
    fields: {
      course: 'bio',
      lecturer: 'Dr. Nour',
      // Bookkeeping the importer wrote; it must not travel.
      source_path: 'bio/cell.md',
      source_kind: 'markdown',
      import_job_id: '3',
      import_copy: 'true',
    },
    status: 'project',
    supertag: 'BOOK',
    createdAt: '2026-11-01T09:15:00.000Z',
    updatedAt: '2026-11-02T10:00:00.000Z',
  },
  {
    id: 8,
    title: 'ملخص المحاضرة',
    content: 'سطر أول',
    fields: { course: 'فيزياء', source_folder: 'Term 1' },
    status: 'archive',
    createdAt: '2026-11-03T08:00:00.000Z',
    updatedAt: '2026-11-03T08:00:00.000Z',
  },
]

/** Export, parse and read back in one call: the round trip as the app runs it. */
function roundTrip(exported: string) {
  const parsed = parseCsv(exported)
  expect(looksLikeNotesCsv(parsed.header)).toBe(true)
  return readNotesCsv(parsed.header, parsed.rows, parsed.rowNumbers)
}

describe('notes CSV round trip', () => {
  it('writes the eight fixed columns, then one property column per user property', () => {
    const parsed = parseCsv(notesToCsv(notes))
    expect(parsed.header.slice(0, NOTES_CSV_COLUMNS.length)).toEqual([...NOTES_CSV_COLUMNS])
    const propertyColumns = parsed.header.slice(NOTES_CSV_COLUMNS.length)
    expect(propertyColumns).toEqual(['property:course', 'property:lecturer'])
    // The import's own bookkeeping is not the learner's data.
    for (const internal of ['source_path', 'source_kind', 'import_job_id', 'import_copy']) {
      expect(propertyColumns).not.toContain(`property:${internal}`)
    }
    // The folder survives as its own column even though source_folder is dropped.
    expect(parsed.rows[1]?.[2]).toBe('Term 1')
  })

  it('reads the table back into the notes it came from', () => {
    const { records, issues } = roundTrip(notesToCsv(notes))
    expect(issues).toEqual([])
    expect(records).toHaveLength(2)

    const first = records[0]!
    expect(first.title).toBe('Cell biology')
    // A body keeps its quotes, its blank line and its bullet, byte for byte.
    expect(first.content).toBe('Mitochondria, "the powerhouse"\n\n- line two')
    expect(first.status).toBe('project')
    expect(first.supertag).toBe('BOOK')
    expect(first.createdAt).toBe('2026-11-01T09:15:00.000Z')
    expect(first.updatedAt).toBe('2026-11-02T10:00:00.000Z')
    expect(first.folderPath).toBe('')
    expect(first.properties).toEqual({ course: 'bio', lecturer: 'Dr. Nour' })

    const second = records[1]!
    expect(second.title).toBe('ملخص المحاضرة')
    expect(second.status).toBe('archive')
    expect(second.supertag).toBeUndefined()
    expect(second.folderPath).toBe('Term 1')
    expect(second.properties).toEqual({ course: 'فيزياء' })
  })

  it('is stable: exporting the read-back notes gives the same table', () => {
    const { records } = roundTrip(notesToCsv(notes))
    const again = notesToCsv(
      records.map((record, index) => ({
        id: notes[index]!.id,
        title: record.title,
        content: record.content,
        fields: {
          ...record.properties,
          ...(record.folderPath ? { source_folder: record.folderPath } : {}),
        },
        status: record.status ?? null,
        supertag: record.supertag ?? null,
        createdAt: record.createdAt ?? null,
        updatedAt: record.updatedAt ?? null,
      })),
    )
    expect(again).toBe(notesToCsv(notes))
  })

  it('only claims a header that is ours, in our order', () => {
    expect(looksLikeNotesCsv([...NOTES_CSV_COLUMNS])).toBe(true)
    expect(looksLikeNotesCsv([...NOTES_CSV_COLUMNS, 'property:course'])).toBe(true)
    // Somebody else's spreadsheet with the same two column names is not ours.
    expect(looksLikeNotesCsv(['title', 'content'])).toBe(false)
    expect(looksLikeNotesCsv(['id', 'title', 'content'])).toBe(false)
    // A reordered table is not the shape this reader understands.
    expect(looksLikeNotesCsv(['title', 'id', ...NOTES_CSV_COLUMNS.slice(2)])).toBe(false)
  })

  it('refuses a value it cannot represent, names the row, and keeps the note', () => {
    const csv = [
      NOTES_CSV_COLUMNS.join(','),
      '1,Bad row,,done,NOT_A_TAG,yesterday,2026-11-02T10:00:00.000Z,body,',
    ].join('\r\n')
    const { records, issues } = roundTrip(csv)
    expect(records).toHaveLength(1)
    expect(records[0]?.status).toBeUndefined()
    expect(records[0]?.supertag).toBeUndefined()
    expect(records[0]?.createdAt).toBeUndefined()
    expect(records[0]?.updatedAt).toBe('2026-11-02T10:00:00.000Z')
    expect(issues.map((item) => item.code).sort()).toEqual([
      'notes-csv-date',
      'notes-csv-status',
      'notes-csv-supertag',
    ])
    expect(issues.every((item) => item.location.startsWith('row 2'))).toBe(true)
  })

  it('does not create a property the note never had', () => {
    const csv = [
      NOTES_CSV_COLUMNS.join(','),
      '1,Only a title,,,,,,,',
      'property:course',
    ].join('\r\n')
    const parsed = parseCsv(csv)
    const { records } = readNotesCsv(parsed.header, parsed.rows, parsed.rowNumbers)
    expect(records[0]?.properties).toEqual({})
  })

  it('skips a row with neither title nor body and says which row it was', () => {
    const csv = [NOTES_CSV_COLUMNS.join(','), '1,,,,,,,', '2,A note,,,,,,body'].join('\r\n')
    const { records, issues } = roundTrip(csv)
    expect(records.map((record) => record.title)).toEqual(['A note'])
    expect(issues).toHaveLength(1)
    expect(issues[0]?.code).toBe('notes-csv-empty-row')
    expect(issues[0]?.location).toBe('row 2')
  })
})
