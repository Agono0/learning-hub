/**
 * A fixed-layout book's pages (18/25 EPB-004): the migration that brings an existing database up to the table, and the
 * three reads the reader needs - a page list without bytes, one page with them, and a re-import that replaces what the
 * source held instead of appending to it. The bytes are stored base64, so the round trip has to be byte-exact for
 * values a JPEG header actually contains, not just for ASCII.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import { MIGRATIONS } from '../src/migrations'
import { readingBookPagesMigration } from '../src/migrations/532-reading-book-pages'
import { createMigrationContext } from '../src/migrations/runner'
import { createSource } from '../src/repos/reading'
import {
  getReadingPosition,
  listBookPages,
  readBookPage,
  saveReadingPosition,
  storeBookPages,
} from '../src/repos/reading-book'

describe('migration 532', () => {
  it('is registered at its own number', () => {
    expect(readingBookPagesMigration.id).toBe(532)
    expect(MIGRATIONS.some((migration) => migration.name === 'reading-book-pages')).toBe(true)
  })

  it('creates the page table and its unique index, idempotently', () => {
    const raw = new Database(':memory:')
    raw.exec('CREATE TABLE sources (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL)')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    readingBookPagesMigration.up(ctx)
    readingBookPagesMigration.up(ctx)
    const tables = raw
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
      .all('reading_book_pages')
    expect(tables).toHaveLength(1)
    const unique = raw
      .prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND name = ?")
      .get('reading_book_pages_ordinal_idx') as { sql: string } | undefined
    expect(unique?.sql).toMatch(/UNIQUE/i)
  })
})

describe("a fixed-layout book's pages", () => {
  let db: LearningHubDB
  let sourceId: number

  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'lh-reading-pages-'))
    db = await initDb({ path: join(dir, 'pages.db') })
    sourceId = createSource({ title: 'رياضيات', content: 'صفحات', kind: 'epub' }, { db }).id
  })

  it('keeps every page whole, in reading order, and replaces them on a re-import', () => {
    // 0xff is what a JPEG starts with; base64 has to give it back unchanged.
    const first = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])
    const second = new Uint8Array(2048).fill(5)

    const written = storeBookPages(
      {
        sourceId,
        pages: [
          {
            href: 'OEBPS/images/p1.jpg',
            mediaType: 'image/jpeg',
            bytes: first,
            textLayer: 'تمرين ١',
          },
          { href: 'OEBPS/images/p2.jpg', mediaType: 'image/jpeg', bytes: second, textLayer: null },
        ],
      },
      { db },
    )
    expect(written).toEqual({ pages: 2, bytes: first.byteLength + 2048 })

    const list = listBookPages(sourceId, { db })
    expect(list.map((page) => page.ordinal)).toEqual([0, 1])
    expect(list.map((page) => page.byteLength)).toEqual([first.byteLength, 2048])
    expect(list[0]?.textLayer).toBe('تمرين ١')
    expect(Object.keys(list[0] ?? {})).not.toContain('dataBase64')

    const page = readBookPage(sourceId, 1, { db })
    expect(page?.mediaType).toBe('image/jpeg')
    expect(page?.bytes.byteLength).toBe(2048)
    expect(page?.bytes[0]).toBe(5)

    const roundTrip = readBookPage(sourceId, 0, { db })
    expect(Array.from(roundTrip?.bytes ?? [])).toEqual(Array.from(first))
    expect(readBookPage(sourceId, 2, { db })).toBeNull()

    // A re-import of a shorter book leaves no page from the old one behind.
    storeBookPages(
      {
        sourceId,
        pages: [{ href: 'OEBPS/images/p1.jpg', mediaType: 'image/jpeg', bytes: first }],
      },
      { db },
    )
    expect(listBookPages(sourceId, { db })).toHaveLength(1)
    expect(readBookPage(sourceId, 1, { db })).toBeNull()
  })

  it('has no pages for a source that was never imported as a fixed-layout book', () => {
    const plain = createSource({ title: 'رواية', content: 'نص', kind: 'epub' }, { db }).id
    expect(listBookPages(plain, { db })).toEqual([])
    expect(readBookPage(plain, 0, { db })).toBeNull()
  })
})

describe('where the reader left off', () => {
  let db: LearningHubDB

  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'lh-reading-position-'))
    db = await initDb({ path: join(dir, 'position.db') })
  })

  it('reopens a fixed book at the page it was left on', () => {
    const source = createSource({ title: 'مصور', content: '', kind: 'epub' }, { db })
    storeBookPages(
      {
        sourceId: source.id,
        pages: [0, 1, 2, 3, 4].map((ordinal) => ({
          href: `p${ordinal}.jpg`,
          mediaType: 'image/jpeg',
          bytes: new Uint8Array([ordinal]),
        })),
      },
      { db },
    )
    // A page is the ordinal, and the percent is how far through the pages it is: page 3 of 5 is 60%.
    saveReadingPosition({ sourceId: source.id, ordinal: 3, charOffset: 0, percent: 60 }, { db })
    const reopened = getReadingPosition(source.id, { db })
    expect(reopened?.ordinal).toBe(3)
    expect(reopened?.charOffset).toBe(0)
    expect(reopened?.percent).toBe(60)
  })

  it("leaves a reflowed book's chapter and character offset exactly as they were written", () => {
    const source = createSource({ title: 'رواية', content: 'نص', kind: 'epub' }, { db })
    saveReadingPosition({ sourceId: source.id, ordinal: 2, charOffset: 40, percent: 12.5 }, { db })
    const reopened = getReadingPosition(source.id, { db })
    expect(reopened?.ordinal).toBe(2)
    expect(reopened?.charOffset).toBe(40)
    expect(reopened?.percent).toBe(12.5)
  })
})
