/**
 * The section tree stored with a chapter (section 5 slice S5-RV5x).
 *
 * The importer used to keep one level: a chapter row with its Markdown, and nothing that said what headings were inside
 * it. `reading_book_chapters.sections` is that structure, written by the import and read back by the book route, so the
 * reader's contents list shows the book's own tree after a reload instead of one row per spine file.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import { readingChapterSectionsMigration } from '../src/migrations/702-reading-chapter-sections'
import { createMigrationContext } from '../src/migrations/runner'
import { createSource } from '../src/repos/reading'
import { getBook, readChapterSections, storeBook } from '../src/repos/reading-book'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-book-sections-')), 's.db') })
  setDb(db)
})

describe('a stored chapter keeps its sections', () => {
  it('writes the sections the importer read and reads them back in order', () => {
    const source = createSource({ title: 'Structured', content: 'x' }, { db })
    storeBook(
      {
        sourceId: source.id,
        detectedDirection: 'ltr',
        chapters: [
          {
            id: 'c1',
            title: 'Part One',
            markdown: '# Part One\n\nintro\n\n## Chapter 1\n\ntext\n\n### 1.1 Scan\n\nmore',
            sections: [
              { id: 'part-one', title: 'Part One', level: 1, offset: 0 },
              { id: 'chapter-1', title: 'Chapter 1', level: 2, offset: 18 },
              { id: '1-1-scan', title: '1.1 Scan', level: 3, offset: 38 },
            ],
          },
          { id: 'c2', title: 'Appendix', markdown: 'plain body with no headings' },
        ],
      },
      { db },
    )

    const stored = getBook(source.id, { db })!
    expect(stored.chapters).toHaveLength(2)
    expect(readChapterSections(stored.chapters[0]!)).toEqual([
      { id: 'part-one', title: 'Part One', level: 1, offset: 0 },
      { id: 'chapter-1', title: 'Chapter 1', level: 2, offset: 18 },
      { id: '1-1-scan', title: '1.1 Scan', level: 3, offset: 38 },
    ])
    // A chapter the importer gave no sections for stores NULL, not an empty list: absent is not the same as empty.
    expect(stored.chapters[1]!.sections).toBeNull()
    expect(readChapterSections(stored.chapters[1]!)).toBeNull()
  })

  it('replaces the sections on a re-import instead of keeping the old tree beside the new one', () => {
    const source = createSource({ title: 'Reimported', content: 'x' }, { db })
    const write = (
      title: string,
      sections: { id: string; title: string; level: 1 | 2 | 3; offset: number }[],
    ) =>
      storeBook(
        {
          sourceId: source.id,
          detectedDirection: 'ltr',
          chapters: [{ id: 'c1', title, markdown: '# A\n\ntext', sections }],
        },
        { db },
      )

    write('First', [{ id: 'a', title: 'A', level: 1, offset: 0 }])
    write('Second', [
      { id: 'a', title: 'A', level: 1, offset: 0 },
      { id: 'b', title: 'B', level: 2, offset: 6 },
    ])

    const stored = getBook(source.id, { db })!
    expect(stored.chapters).toHaveLength(1)
    expect(readChapterSections(stored.chapters[0]!)?.map((section) => section.title)).toEqual([
      'A',
      'B',
    ])
  })

  it('treats a row that will not parse as no sections rather than failing the open', () => {
    const source = createSource({ title: 'Broken', content: 'x' }, { db })
    storeBook(
      {
        sourceId: source.id,
        detectedDirection: 'ltr',
        chapters: [{ id: 'c1', title: 'A', markdown: '# A\n\ntext' }],
      },
      { db },
    )
    const stored = getBook(source.id, { db })!
    const row = { ...stored.chapters[0]!, sections: '{not json' }
    expect(readChapterSections(row)).toBeNull()
    // A stored list with a junk member keeps the members it can read.
    expect(
      readChapterSections({
        ...stored.chapters[0]!,
        sections: JSON.stringify([{ id: 'a', title: 'A', level: 2, offset: 0 }, { nope: true }]),
      }),
    ).toEqual([{ id: 'a', title: 'A', level: 2, offset: 0 }])
  })
})

describe('migration 702', () => {
  it('adds the column to a table that predates it, and is safe to run twice', () => {
    const raw = new Database(':memory:')
    raw.exec(`CREATE TABLE reading_book_chapters (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      source_id INTEGER NOT NULL,
      ordinal INTEGER NOT NULL,
      spine_id TEXT NOT NULL,
      title TEXT NOT NULL,
      markdown TEXT NOT NULL
    )`)
    raw.exec(`INSERT INTO reading_book_chapters (source_id, ordinal, spine_id, title, markdown)
      VALUES (1, 0, 'c1', 'A', '# A')`)
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)

    expect(ctx.hasColumn('reading_book_chapters', 'sections')).toBe(false)
    readingChapterSectionsMigration.up(ctx)
    expect(ctx.hasColumn('reading_book_chapters', 'sections')).toBe(true)
    // Running it again must not throw: the runner may replay a step on a database that already has the column.
    readingChapterSectionsMigration.up(ctx)
    const rows = raw.prepare('SELECT title, sections FROM reading_book_chapters').all() as {
      title: string
      sections: string | null
    }[]
    expect(rows).toEqual([{ title: 'A', sections: null }])
  })

  it('does nothing when the table is missing, so it cannot fail on a database that never had a book', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    expect(() => readingChapterSectionsMigration.up(ctx)).not.toThrow()
    expect(ctx.hasTable('reading_book_chapters')).toBe(false)
  })
})
