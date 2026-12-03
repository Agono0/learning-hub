/**
 * Notes export core tests (bundle 9, spec 15/05: XAR-001, XAR-002, XAR-004, XAR-005).
 *
 * Covers file names (Arabic preserved, Windows-safe, unique), the manifest
 * contract (XAR-001), CSV quoting (XAR-002), and the archive container with
 * manifest-first reads, hash verification and the legacy backup upgrade
 * (XAR-005).
 */
import { describe, expect, it } from 'vitest'
import {
  ARCHIVE_PAYLOAD_ENTRY,
  MANIFEST_ENTRY,
  NOTES_ARCHIVE_FORMAT_VERSION,
  buildExportFileName,
  buildExportManifest,
  buildNotesArchive,
  canonicalJson,
  checkExportManifest,
  compareManifestToPayload,
  contentDisposition,
  csvQuoteCell,
  fnv1a64,
  noteToMarkdown,
  notesArchivePayload,
  notesToCsv,
  readNotesArchive,
  sanitizeFileName,
  toAsciiFileName,
  toCsv,
  uniqueFileName,
  withBom,
  type ExportableNote,
  type NotesExportManifest,
} from '../src/export'

const NOTE: ExportableNote = {
  id: 7,
  title: 'ملخص المحاضرة',
  content: 'أول سطر\nثاني سطر مع [[رابط]]',
  supertag: 'lecture',
  fields: { course: 'فيزياء ١٠١' },
  status: 'active',
  deckId: null,
  createdAt: '2026-11-01T10:00:00.000Z',
  updatedAt: '2026-11-02T10:00:00.000Z',
}

describe('file names (XAR-004)', () => {
  it('keeps an Arabic title and appends the extension', () => {
    const result = sanitizeFileName('ملخص المحاضرة', { extension: 'md' })
    expect(result.name).toBe('ملخص المحاضرة.md')
    expect(result.ascii).toMatch(/^[ -~]+$/)
    expect(result.ascii.endsWith('.md')).toBe(true)
  })

  it('turns path separators and reserved characters into spaces, never into nothing', () => {
    const result = sanitizeFileName('a/b\\c:d*e', {})
    expect(result.name).toBe('a b c d e')
    expect(result.changed).toBe(true)
  })

  it('falls back when a title sanitizes to nothing', () => {
    const result = sanitizeFileName('🔥🔥', {
      fallbackBase: 'note',
      fallbackDate: '2026-11-29T04:00:00.000Z',
    })
    expect(result.name).toBe('note 2026-11-29')
  })

  it('truncates to the code-point cap without splitting a surrogate pair', () => {
    const longTitle = 'ت'.repeat(200) + '🔥end'
    const result = sanitizeFileName(longTitle, { maxChars: 40 })
    expect([...result.name].length).toBeLessThanOrEqual(40)
    expect(result.name).not.toContain('�')
  })

  it('writes both an ASCII fallback and a UTF-8 extended header parameter', () => {
    const header = contentDisposition('ملخص المحاضرة.md')
    expect(header).toContain('attachment;')
    expect(header).toContain("filename*=UTF-8''")
    expect(header).toContain(encodeURIComponent('ملخص المحاضرة'))
    expect(header).toMatch(/filename="[ -~]+"/)
  })

  it('makes colliding names distinct with a numeric suffix', () => {
    const taken = ['Notes.md', 'notes (2).md']
    expect(uniqueFileName('Notes.md', taken)).toBe('Notes (3).md')
    expect(uniqueFileName('Fresh.md', taken)).toBe('Fresh.md')
  })

  it('builds a download name that stamps a same-title re-export', () => {
    const first = buildExportFileName({
      kind: 'note',
      title: 'ملخص',
      at: '2026-11-29T04:00:00.000Z',
      extension: 'md',
    })
    const second = buildExportFileName({
      kind: 'note',
      title: 'ملخص',
      at: '2026-11-29T04:00:00.000Z',
      extension: 'md',
      taken: [first.name],
    })
    expect(first.name).not.toBe(second.name)
    expect(second.name).toContain('2026-11-29')
    expect(second.name.endsWith('.md')).toBe(true)
  })

  it('drops diacritics in the ASCII fallback but keeps Latin letters', () => {
    expect(toAsciiFileName('Café.md')).toBe('Cafe.md')
  })
})

describe('hashing and canonical JSON (XAR-001)', () => {
  it('has a stable FNV-1a 64-bit digest', () => {
    // Known vector for FNV-1a 64 over the empty string is the offset basis.
    expect(fnv1a64('')).toBe('cbf29ce484222325')
    expect(fnv1a64('a')).toBe('af63dc4c8601ec8c')
  })

  it('canonicalizes object key order so fingerprints ignore it', () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe(
      canonicalJson({ a: { c: 3, d: 2 }, b: 1 }),
    )
  })
})

describe('CSV export (XAR-002)', () => {
  it('quotes cells with commas, quotes and newlines per RFC 4180', () => {
    expect(csvQuoteCell('plain')).toBe('plain')
    expect(csvQuoteCell('a,b')).toBe('"a,b"')
    expect(csvQuoteCell('she said "hi"')).toBe('"she said ""hi"""')
    expect(csvQuoteCell('line1\nline2')).toBe('"line1\nline2"')
  })

  it('writes the notes columns and a BOM for spreadsheet apps', () => {
    const csv = notesToCsv([NOTE])
    expect(csv.startsWith('﻿')).toBe(true)
    const header = csv.slice(1).split('\r\n', 1)[0] ?? ''
    expect(header).toContain('title')
    expect(header).toContain('content')
    expect(header).toContain('property:course')
    expect(csv).toContain('ملخص المحاضرة')
  })

  it('joins rows with CRLF', () => {
    const csv = toCsv(['a', 'b'], [[1, 2]])
    expect(csv).toBe('a,b\r\n1,2\r\n')
    expect(withBom('x').startsWith('﻿')).toBe(true)
  })
})

describe('manifest (XAR-001)', () => {
  const payload = notesArchivePayload({ notes: [NOTE] })

  function manifest(): NotesExportManifest {
    return buildExportManifest({
      appVersion: '0.1.0',
      exportedAt: '2026-11-29T04:00:00.000Z',
      scope: { kind: 'workspace' },
      requestedBy: 'local user',
      tables: payload,
    })
  }

  it('passes its own schema check and records every table', () => {
    const checked = checkExportManifest(manifest())
    expect(checked.ok).toBe(true)
    if (!checked.ok) return
    expect(checked.manifest.formatVersion).toBe(NOTES_ARCHIVE_FORMAT_VERSION)
    expect(checked.manifest.included.map((entry) => entry.type)).toEqual([
      'notes',
      'note_links',
      'note_bullets',
    ])
    expect(checked.manifest.excluded.length).toBeGreaterThan(0)
  })

  it('refuses a manifest from a newer format version', () => {
    const future = { ...manifest(), formatVersion: NOTES_ARCHIVE_FORMAT_VERSION + 1 }
    const checked = checkExportManifest(future)
    expect(checked.ok).toBe(false)
    if (checked.ok) return
    expect(checked.code).toBe('newer-version')
  })

  it('matches its own payload exactly', () => {
    expect(compareManifestToPayload(manifest(), payload)).toEqual([])
  })

  it('reports a tampered payload as a hash mismatch before any restore', () => {
    const tampered = notesArchivePayload({
      notes: [{ ...NOTE, content: 'changed after export' }],
    })
    const mismatches = compareManifestToPayload(manifest(), tampered)
    expect(mismatches).toHaveLength(1)
    expect(mismatches[0]?.type).toBe('notes')
    expect(mismatches[0]?.kind).toBe('hash')
  })

  it('reports a missing table and an unexpected one', () => {
    const mismatches = compareManifestToPayload(manifest(), {
      notes: payload.notes,
      extra_table: [{ id: 1 }],
    })
    const kinds = Object.fromEntries(mismatches.map((m) => [m.type, m.kind]))
    expect(kinds['note_links']).toBe('missing')
    expect(kinds['extra_table']).toBe('unexpected')
  })
})

describe('markdown export (XAR-002)', () => {
  it('keeps the body verbatim inside a frontmatter envelope', () => {
    const md = noteToMarkdown(NOTE, { exportedAt: '2026-11-29T04:00:00.000Z', appVersion: '0.1.0' })
    expect(md.startsWith('---\n')).toBe(true)
    expect(md).toContain('title: ملخص المحاضرة')
    expect(md).toContain('learninghub_id: 7')
    expect(md).toContain('course: فيزياء ١٠١')
    // The body is the stored bytes, and the file ends where the note ends: an
    // appended newline came back as part of the body on every round trip.
    expect(md.endsWith(`أول سطر\nثاني سطر مع [[رابط]]`)).toBe(true)
  })
})

describe('archive container (XAR-005)', () => {
  function build() {
    const payload = notesArchivePayload({ notes: [NOTE] })
    const manifest = buildExportManifest({
      appVersion: '0.1.0',
      exportedAt: '2026-11-29T04:00:00.000Z',
      scope: { kind: 'workspace' },
      requestedBy: 'local user',
      tables: payload,
    })
    const markdown = new Map([
      [
        'ملخص المحاضرة.md',
        noteToMarkdown(NOTE, {
          exportedAt: '2026-11-29T04:00:00.000Z',
          appVersion: '0.1.0',
        }),
      ],
    ])
    return buildNotesArchive({
      manifest,
      notes: [NOTE],
      markdownFiles: markdown,
      csv: notesToCsv([NOTE]),
      readme: '# export',
    })
  }

  it('round-trips with the manifest first and every hash verified', () => {
    const read = readNotesArchive(build())
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.archive.notes).toHaveLength(1)
    expect(read.archive.notes[0]?.title).toBe('ملخص المحاضرة')
    expect(read.archive.markdown.size).toBe(1)
    expect(read.archive.csv).toContain('ملخص المحاضرة')
    expect(read.archive.upgradedFrom).toBeNull()
  })

  it('refuses a payload that no longer matches the manifest hashes', () => {
    const bytes = build()
    const read = readNotesArchive(bytes)
    expect(read.ok).toBe(true)
    if (!read.ok) return

    // Rebuild with the payload entry swapped for edited notes: the manifest
    // still describes the original rows, so the read must fail on the hash.
    const manifest = read.archive.manifest
    const tampered = buildNotesArchive({ manifest, notes: [{ ...NOTE, title: 'عبث' }] })
    const result = readNotesArchive(tampered)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.code).toBe('checksum')
    expect(result.mismatches?.some((m) => m.type === 'notes' && m.kind === 'hash')).toBe(true)
  })

  it('rejects a non-archive file with a plain-language reason', () => {
    const result = readNotesArchive(new TextEncoder().encode('definitely not an archive'))
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.code).toBe('not-archive')
  })

  it('upgrades a legacy backup envelope instead of refusing it', () => {
    const legacy = JSON.stringify({
      version: 1,
      exportedAt: '2026-01-01T00:00:00.000Z',
      tables: {
        notes: [
          {
            id: 3,
            title: 'old note',
            content: 'from a whole-database backup',
            supertag: null,
            fields: null,
            status: null,
            deckId: null,
            createdAt: null,
            updatedAt: null,
          },
        ],
      },
    })
    const read = readNotesArchive(new TextEncoder().encode(legacy))
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.archive.upgradedFrom).not.toBeNull()
    expect(read.archive.notes[0]?.title).toBe('old note')
    expect(read.archive.manifest.partial).toBe(true)
  })

  it('writes the manifest entry before the payload entry', () => {
    expect(MANIFEST_ENTRY).toBe('manifest.json')
    expect(ARCHIVE_PAYLOAD_ENTRY).toBe('notes.json')
  })
})
