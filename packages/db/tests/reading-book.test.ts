/**
 * The reader's book (18/25 EPB-002, 18/30 RDM-005/006): the unnumbered migration that brings an existing database up
 * to the schema, the spine stored in reading order and replaced on re-import, the per-book direction override, the
 * position written once per source with the later write winning, and reader settings that survive a row an older
 * build wrote.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import { MIGRATIONS } from '../src/migrations'
import { readingBookMigration } from '../src/migrations/reading-book'
import { readingBookPagesMigration } from '../src/migrations/reading-book-pages'
import { createMigrationContext } from '../src/migrations/runner'
import { createSource } from '../src/repos/reading'
import {
  getBook,
  getReaderSettings,
  getReadingPosition,
  saveReaderSettings,
  saveReadingPosition,
  listBookPages,
  readBookPage,
  setBookDirection,
  storeBook,
  storeBookPages,
} from '../src/repos/reading-book'

const TABLES = [
  'reading_books',
  'reading_book_chapters',
  'reading_positions',
  'reading_prefs',
]

describe('the unnumbered reading migration', () => {
  it('is not registered, so the merger owns its number and position', () => {
    expect(MIGRATIONS.some((m) => m.name === 'reading-book')).toBe(false)
    expect(readingBookMigration.id).toBe(0)
  })

  it('creates every table and index, idempotently', () => {
    const raw = new Database(':memory:')
    raw.exec('CREATE TABLE sources (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL)')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    readingBookMigration.up(ctx)
    readingBookMigration.up(ctx)
    for (const table of TABLES) {
      const rows = raw
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
        .all(table)
      expect(rows, table).toHaveLength(1)
    }
    const unique = raw
      .prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND name = ?")
      .get('reading_book_chapters_ordinal_idx') as { sql: string } | undefined
    expect(unique?.sql).toMatch(/UNIQUE/i)
  })
})

describe('the book repository', () => {
  let db: LearningHubDB
  let sourceId: number

  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'lh-reading-book-'))
    db = await initDb({ path: join(dir, 'reading.db') })
    sourceId = createSource(
      { title: 'كتاب', content: 'text', kind: 'epub' },
      { db },
    ).id
  })

  it('has no book for a source that was never imported as one', () => {
    expect(getBook(sourceId, { db })).toBeNull()
  })

  it('stores the spine in reading order', () => {
    storeBook(
      {
        sourceId,
        detectedDirection: 'rtl',
        chapters: [
          { id: 'c1', title: 'الأول', markdown: 'نص أول' },
          { id: 'c2', title: 'الثاني', markdown: 'نص ثانٍ' },
        ],
      },
      { db },
    )
    const stored = getBook(sourceId, { db })
    expect(stored?.chapters.map((c) => c.ordinal)).toEqual([0, 1])
    expect(stored?.chapters.map((c) => c.spineId)).toEqual(['c1', 'c2'])
    expect(stored?.book.direction).toBeNull()
  })

  it('replaces the spine on re-import instead of appending to it', () => {
    storeBook(
      {
        sourceId,
        detectedDirection: 'rtl',
        chapters: [{ id: 'c1', title: 'الأول', markdown: 'نص أول' }],
      },
      { db },
    )
    expect(getBook(sourceId, { db })?.chapters).toHaveLength(1)
  })

  it('keeps the reader direction override across a re-import', () => {
    setBookDirection(sourceId, 'ltr', { db })
    storeBook(
      {
        sourceId,
        detectedDirection: 'rtl',
        chapters: [{ id: 'c1', title: 'الأول', markdown: 'نص أول' }],
      },
      { db },
    )
    expect(getBook(sourceId, { db })?.book.direction).toBe('ltr')
    setBookDirection(sourceId, null, { db })
    expect(getBook(sourceId, { db })?.book.direction).toBeNull()
  })

  it('writes one position per source, with the later write winning', () => {
    saveReadingPosition(
      { sourceId, ordinal: 0, charOffset: 3, percent: 12.5, device: 'phone', now: new Date('2026-12-02T01:00:00Z') },
      { db },
    )
    saveReadingPosition(
      { sourceId, ordinal: 1, charOffset: 0, percent: 55, device: 'laptop', now: new Date('2026-12-02T02:00:00Z') },
      { db },
    )
    const position = getReadingPosition(sourceId, { db })
    expect(position).toMatchObject({ ordinal: 1, charOffset: 0, percent: 55, device: 'laptop' })
    expect(position?.updatedAt).toBe('2026-12-02T02:00:00.000Z')
  })

  it('clamps a position it is handed before it stores it', () => {
    const saved = saveReadingPosition(
      { sourceId, ordinal: -4, charOffset: -9, percent: 400 },
      { db },
    )
    expect(saved).toMatchObject({ ordinal: 0, charOffset: 0, percent: 100 })
  })

  it('has no position for a book nobody has opened', () => {
    const other = createSource({ title: 'other', content: 'x', kind: 'epub' }, { db })
    expect(getReadingPosition(other.id, { db })).toBeNull()
  })

  it('gives the defaults before anyone changes a setting', () => {
    expect(getReaderSettings({ db })).toEqual({
      fontId: 'noto-naskh-arabic',
      sizeLevel: 2,
      lineHeight: 1.7,
      direction: 'auto',
    })
  })

  it('round-trips the reader settings through the stored row', () => {
    saveReaderSettings(
      { fontId: 'amiri', sizeLevel: 4, lineHeight: 1.9, direction: 'rtl' },
      { db },
    )
    expect(getReaderSettings({ db })).toEqual({
      fontId: 'amiri',
      sizeLevel: 4,
      lineHeight: 1.9,
      direction: 'rtl',
    })
  })

  it('falls back per field when the stored row was written by an older build', () => {
    db.run(
      "UPDATE reading_prefs SET settings = '{\"fontId\":\"gone\",\"sizeLevel\":99}' WHERE id = 'default'",
    )
    const settings = getReaderSettings({ db })
    expect(settings.fontId).toBe('noto-naskh-arabic')
    expect(settings.sizeLevel).toBe(5)
    expect(settings.lineHeight).toBe(1.7)
  })
})

describe("a fixed-layout book's pages", () => {
  it('keeps every page whole, in reading order, and replaces them on a re-import', () => {
    const source = createSource({ kind: 'epub', title: 'رياضيات', content: 'صفحات', priority: 50 })
    const first = new Uint8Array(1024).fill(3)
    const second = new Uint8Array(2048).fill(5)

    const written = storeBookPages({
      sourceId: source.id,
      pages: [
        { href: 'OEBPS/images/p1.jpg', mediaType: 'image/jpeg', bytes: first, textLayer: 'تمرين ١' },
        { href: 'OEBPS/images/p2.jpg', mediaType: 'image/jpeg', bytes: second, textLayer: null },
      ],
    })
    expect(written).toEqual({ pages: 2, bytes: 3072 })

    const list = listBookPages(source.id)
    expect(list.map((page) => page.ordinal)).toEqual([0, 1])
    expect(list.map((page) => page.byteLength)).toEqual([1024, 2048])
    expect(list[0]?.textLayer).toBe('تمرين ١')

    const page = readBookPage(source.id, 1)
    expect(page?.mediaType).toBe('image/jpeg')
    expect(page?.bytes.byteLength).toBe(2048)
    expect(page?.bytes[0]).toBe(5)
    expect(readBookPage(source.id, 2)).toBeNull()

    // A re-import of a shorter book leaves no page from the old one behind.
    storeBookPages({
      sourceId: source.id,
      pages: [{ href: 'OEBPS/images/p1.jpg', mediaType: 'image/jpeg', bytes: first }],
    })
    expect(listBookPages(source.id)).toHaveLength(1)
    expect(readBookPage(source.id, 1)).toBeNull()
  })

  it('creates the page table from its own unnumbered migration, idempotently', () => {
    const raw = new Database(':memory:')
    raw.exec('CREATE TABLE sources (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL)')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    readingBookPagesMigration.up(ctx)
    readingBookPagesMigration.up(ctx)
    const rows = raw
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
      .all('reading_book_pages')
    expect(rows).toHaveLength(1)
    // Not registered: the merger sets the number, the file name and the position at merge.
    expect(readingBookPagesMigration.id).toBe(0)
    expect(MIGRATIONS.some((migration) => migration.name === 'reading-book-pages')).toBe(false)
  })
})
