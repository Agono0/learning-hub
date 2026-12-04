/**
 * The navigation depth stored with a chapter (section 5 slice S5-RV5B).
 *
 * The importer reads the book's own navigation document now, so a chapter's place in the tree (top level, or nested
 * under a part) is a fact the headingless page cannot restate. `reading_book_chapters.depth` keeps it, the way
 * `sections` keeps the headings: written by the import, read back by the book route, so a reopened book draws the
 * same contents list without re-parsing the file.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildBook } from '@learning-hub/core'
import { initDb, setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import { readingChapterDepthMigration } from '../src/migrations/703-reading-chapter-depth'
import { createMigrationContext } from '../src/migrations/runner'
import { createSource } from '../src/repos/reading'
import {
  getBook,
  readChapterDepth,
  readChapterSections,
  storeBook,
} from '../src/repos/reading-book'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-book-depth-')), 's.db') })
  setDb(db)
})

describe('a stored chapter keeps the depth its navigation declared', () => {
  it('writes the depth and reads it back; a chapter with no navigation stores NULL', () => {
    const source = createSource({ title: 'Navigated', content: 'x' }, { db })
    storeBook(
      {
        sourceId: source.id,
        detectedDirection: 'ltr',
        chapters: [
          {
            id: 'c1',
            title: 'Chapter 1: Survey',
            markdown: 'a headingless page the nav still places',
            sections: [{ id: '1-1-scanning', title: '1.1 Scanning', level: 3, offset: 0 }],
            depth: 1,
          },
          { id: 'c2', title: 'Plain Chapter', markdown: '# Plain Chapter\n\na headed page' },
        ],
      },
      { db },
    )

    const stored = getBook(source.id, { db })!
    expect(stored.chapters).toHaveLength(2)
    expect(readChapterDepth(stored.chapters[0]!)).toBe(1)
    expect(readChapterSections(stored.chapters[0]!)?.map((section) => section.title)).toEqual([
      '1.1 Scanning',
    ])
    // A book with no navigation document stores NULL, and NULL reads as "no declared depth", not as zero.
    expect(stored.chapters[1]!.depth).toBeNull()
    expect(readChapterDepth(stored.chapters[1]!)).toBeNull()
  })

  it('rebuilds the same contents tree after a reload, the way the book route does', () => {
    const source = createSource({ title: 'Reloaded', content: 'x' }, { db })
    storeBook(
      {
        sourceId: source.id,
        detectedDirection: 'ltr',
        chapters: [
          {
            id: 'c1',
            title: 'Chapter 1: Survey',
            markdown: 'a headingless page the nav still places',
            sections: [{ id: '1-1-scanning', title: '1.1 Scanning', level: 3, offset: 0 }],
            depth: 1,
          },
          { id: 'c2', title: 'Chapter 2: Read', markdown: 'another headingless page', depth: 1 },
        ],
      },
      { db },
    )

    const stored = getBook(source.id, { db })!
    const book = buildBook({
      title: 'Reloaded',
      chapters: stored.chapters.map((chapter) => {
        const sections = readChapterSections(chapter)
        const depth = readChapterDepth(chapter)
        return {
          id: chapter.spineId,
          title: chapter.title,
          content: chapter.markdown,
          ...(sections ? { sections } : {}),
          ...(depth !== null ? { depth } : {}),
        }
      }),
    })

    expect(book.toc.map((row) => row.title)).toEqual([
      'Chapter 1: Survey',
      '1.1 Scanning',
      'Chapter 2: Read',
    ])
    expect(book.toc.map((row) => row.depth)).toEqual([1, 2, 1])
  })

  it('treats a depth outside 0-2 as no depth rather than drawing from a value it cannot trust', () => {
    const source = createSource({ title: 'Odd', content: 'x' }, { db })
    storeBook(
      {
        sourceId: source.id,
        detectedDirection: 'ltr',
        chapters: [{ id: 'c1', title: 'A', markdown: '# A\n\ntext', depth: 1 }],
      },
      { db },
    )
    const stored = getBook(source.id, { db })!
    expect(readChapterDepth({ ...stored.chapters[0]!, depth: 7 })).toBeNull()
    expect(readChapterDepth({ ...stored.chapters[0]!, depth: 2 })).toBe(2)
  })
})

describe('migration 703', () => {
  it('adds the column to a table that predates it, and is safe to run twice', () => {
    const raw = new Database(':memory:')
    raw.exec(`CREATE TABLE reading_book_chapters (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      source_id INTEGER NOT NULL,
      ordinal INTEGER NOT NULL,
      spine_id TEXT NOT NULL,
      title TEXT NOT NULL,
      markdown TEXT NOT NULL,
      sections TEXT
    )`)
    raw.exec(`INSERT INTO reading_book_chapters (source_id, ordinal, spine_id, title, markdown)
      VALUES (1, 0, 'c1', 'A', '# A')`)
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)

    expect(ctx.hasColumn('reading_book_chapters', 'depth')).toBe(false)
    readingChapterDepthMigration.up(ctx)
    expect(ctx.hasColumn('reading_book_chapters', 'depth')).toBe(true)
    // Running it again must not throw: the runner may replay a step on a database that already has the column.
    readingChapterDepthMigration.up(ctx)
    const rows = raw.prepare('SELECT title, depth FROM reading_book_chapters').all() as {
      title: string
      depth: number | null
    }[]
    expect(rows).toEqual([{ title: 'A', depth: null }])
  })

  it('does nothing when the table is missing, so it cannot fail on a database that never had a book', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    expect(() => readingChapterDepthMigration.up(ctx)).not.toThrow()
    expect(ctx.hasTable('reading_book_chapters')).toBe(false)
  })
})
