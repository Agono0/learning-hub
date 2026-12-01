import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  INDEX_LOCATION,
  deleteDocumentRows,
  deleteInkPageRows,
  disableSearch,
  emptyIndex,
  includedInExport,
  privacyRow,
  queryLogEntry,
  type SearchIndex,
} from '../src/search/privacy'

const index: SearchIndex = {
  location: INDEX_LOCATION,
  rows: [
    { kind: 'document', id: 'd1', documentId: 'doc-1', text: 'body' },
    { kind: 'highlight', id: 'h1', documentId: 'doc-1', text: 'quote' },
    { kind: 'ink', id: 'p9', documentId: 'doc-2', text: 'handwriting' },
    { kind: 'document', id: 'd2', documentId: 'doc-2', text: 'other' },
  ],
}

describe('search index privacy (LSR-008)', () => {
  it("the index lives in the reader's own database", () => {
    expect(INDEX_LOCATION).toBe('user-database')
    expect(emptyIndex().location).toBe('user-database')
  })

  it('deleting a document removes its rows at once, highlights included', () => {
    const after = deleteDocumentRows(index, 'doc-1')
    expect(after.rows.map((r) => r.id)).toEqual(['p9', 'd2'])
  })

  it('an ink page takes its recognized text with it', () => {
    expect(deleteInkPageRows(index, 'p9').rows.map((r) => r.id)).toEqual(['d1', 'h1', 'd2'])
  })

  it('query text is never logged, only a count and a duration', () => {
    const entry = queryLogEntry(41.6)
    expect(entry).toEqual({ count: 1, durationMs: 42 })
    expect(Object.keys(entry).sort()).toEqual(['count', 'durationMs'])
    expect(JSON.stringify(entry)).not.toContain('neural')
  })

  it('turning search off deletes the index and leaves documents intact', () => {
    const result = disableSearch(index)
    expect(result.index.rows).toHaveLength(0)
    expect(result.documents).toBe('unchanged')
    expect(result.note).toBe('l6.search.privacy.disabled')
  })

  it('the index is in a full export and out of a document export, and the panel says what it is', () => {
    expect(includedInExport('everything')).toBe(true)
    expect(includedInExport('document')).toBe(false)
    expect(privacyRow()).toEqual({ label: 'l6.search.privacy.row', retention: 'same-as-document' })
  })
})

describe('the query is never logged (LSR-008 rule 6)', () => {
  // A source-level guard, not a comment: any logging call in the search modules fails this test, so the rule cannot
  // be lost by someone adding one line during a debugging session.
  it('no search module contains a logging call', () => {
    const dir = fileURLToPath(new URL('../src/search/', import.meta.url))
    const offenders: string[] = []
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.ts'))) {
      const lines = readFileSync(join(dir, file), 'utf8').split('\n')
      lines.forEach((line, index) => {
        if (/console\s*\./.test(line)) offenders.push(`${file}:${index + 1} console`)
        if (/\blogger\b/.test(line)) offenders.push(`${file}:${index + 1} logger`)
        if (/\b(?:log|track|record|audit)\w*\s*\([^)]*\bquery\b/i.test(line)) {
          offenders.push(`${file}:${index + 1} query passed to a log call`)
        }
      })
    }
    expect(offenders).toEqual([])
  })
})
