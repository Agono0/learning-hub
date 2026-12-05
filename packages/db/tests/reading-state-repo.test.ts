/** Migrations 388-390 and 411 and the reading state repository (spec 18/02 PDF-001, PDF-002, PDF-004). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMigrationContext } from '../src/migrations'
import { readingPositionsMigration } from '../src/migrations/388-reading-positions'
import { readingBookmarksMigration } from '../src/migrations/389-reading-bookmarks'
import { pdfPagesMigration } from '../src/migrations/390-pdf-pages'
import { pdfOutlineMigration } from '../src/migrations/411-pdf-outline'
import { getRawDb, initDb, readingStateRepo, setDb, type LearningHubDB } from '../src/index'

let db: LearningHubDB
const now = new Date('2026-12-01T09:00:00Z')
const later = (s: number) => new Date(now.getTime() + s * 1000)

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'rd-')), 'db.sqlite') })
  setDb(db)
  for (const m of [
    readingPositionsMigration,
    readingBookmarksMigration,
    pdfPagesMigration,
    pdfOutlineMigration,
  ]) {
    m.up(createMigrationContext(getRawDb()))
    // Idempotent: a second run changes nothing and does not throw.
    m.up(createMigrationContext(getRawDb()))
  }
})

describe('reading positions', () => {
  it('has no position before the first save', () => {
    expect(readingStateRepo.getPosition(1, 'u1')).toBeNull()
  })

  it('saves a position and reloads it', () => {
    const saved = readingStateRepo.savePosition(
      { documentId: 1, actorId: 'u1', page: 12, fraction: 0.4, pageCount: 100 },
      { now },
    )
    expect(saved.page).toBe(12)
    expect(readingStateRepo.getPosition(1, 'u1')?.fraction).toBeCloseTo(0.4)
  })

  it('overwrites the same row instead of adding one', () => {
    readingStateRepo.savePosition({ documentId: 1, actorId: 'u1', page: 3 }, { now })
    readingStateRepo.savePosition(
      { documentId: 1, actorId: 'u1', page: 4, fraction: 0.5, pageCount: 20 },
      { now: later(10) },
    )
    expect(readingStateRepo.getPosition(1, 'u1')).toMatchObject({ page: 4, pageCount: 20 })
    expect(readingStateRepo.getPosition(1, 'u1')?.updatedAt).toBe(later(10).toISOString())
    expect(readingStateRepo.recentDocuments('u1')).toHaveLength(1)
  })

  it('clamps a position into the document', () => {
    expect(
      readingStateRepo.savePosition(
        { documentId: 1, actorId: 'u1', page: 500, pageCount: 10 },
        { now },
      ).page,
    ).toBe(10)
    expect(
      readingStateRepo.savePosition(
        { documentId: 2, actorId: 'u1', page: 0, fraction: -1 },
        { now },
      ).page,
    ).toBe(1)
  })

  it('keeps each reader and document apart, and lists the most recent first', () => {
    readingStateRepo.savePosition({ documentId: 1, actorId: 'u1', page: 2 }, { now })
    readingStateRepo.savePosition({ documentId: 2, actorId: 'u1', page: 5 }, { now: later(5) })
    readingStateRepo.savePosition({ documentId: 1, actorId: 'u2', page: 9 }, { now: later(9) })
    expect(readingStateRepo.recentDocuments('u1').map((r) => r.documentId)).toEqual([2, 1])
    expect(readingStateRepo.recentDocuments('u2').map((r) => r.documentId)).toEqual([1])
    expect(readingStateRepo.getPosition(1, 'u2')?.page).toBe(9)
    expect(readingStateRepo.getPosition(1, 'u1')?.page).toBe(2)
  })
})

describe('bookmarks', () => {
  const mark = (key: string, page: number, fraction = 0, label: string | null = null) =>
    readingStateRepo.addBookmark(
      { key, documentId: 1, page, fraction, label, authorId: 'u1' },
      { now },
    )

  it('adds one, keeps its label trimmed, and is a no-op for the same key', () => {
    const first = mark('b1', 4, 0.2, '  Chapter 2  ')
    expect(first.created).toBe(true)
    expect(first.bookmark?.label).toBe('Chapter 2')
    expect(mark('b1', 9).created).toBe(false)
    expect(readingStateRepo.listBookmarks(1, 'u1')).toHaveLength(1)
    expect(readingStateRepo.listBookmarks(1, 'u1')[0]?.page).toBe(4)
  })

  it('lists bookmarks in reading order and hides other documents', () => {
    mark('b1', 5)
    mark('b2', 2, 0.5)
    mark('b3', 2, 0.1)
    readingStateRepo.addBookmark({ key: 'b9', documentId: 2, page: 1, authorId: 'u1' }, { now })
    expect(readingStateRepo.listBookmarks(1, 'u1').map((b) => b.page)).toEqual([2, 2, 5])
    expect(readingStateRepo.listBookmarks(2, 'u1')).toHaveLength(1)
  })

  it('removes once, then reports the key as gone, and keeps the tombstone out of the list', () => {
    mark('b1', 5)
    expect(readingStateRepo.removeBookmark('b1', 'u1', { now: later(1) })).toBe(true)
    expect(readingStateRepo.listBookmarks(1, 'u1')).toHaveLength(0)
    expect(readingStateRepo.removeBookmark('b1', 'u1')).toBe(false)
  })

  it('does not list or remove a mark another reader made', () => {
    mark('b1', 5)
    readingStateRepo.addBookmark({ key: 'b2', documentId: 1, page: 7, authorId: 'u2' }, { now })
    expect(readingStateRepo.listBookmarks(1, 'u1').map((b) => b.page)).toEqual([5])
    expect(readingStateRepo.listBookmarks(1, 'u2').map((b) => b.page)).toEqual([7])
    expect(readingStateRepo.removeBookmark('b2', 'u1')).toBe(false)
    expect(readingStateRepo.listBookmarks(1, 'u2')).toHaveLength(1)
  })

  it('refuses a key another reader already holds instead of answering with their mark', () => {
    mark('b1', 4, 0.2, 'mine')
    const clash = readingStateRepo.addBookmark(
      { key: 'b1', documentId: 1, page: 9, label: 'theirs', authorId: 'u2' },
      { now },
    )
    expect(clash.conflict).toBe(true)
    expect(clash.bookmark).toBeNull()
    expect(readingStateRepo.listBookmarks(1, 'u1').map((b) => b.label)).toEqual(['mine'])
    expect(readingStateRepo.listBookmarks(1, 'u2')).toHaveLength(0)
  })

  it('clamps a page and a fraction that make no sense', () => {
    const b = mark('b1', -3, 4)
    expect(b.bookmark?.page).toBe(1)
    expect(b.bookmark?.fraction).toBe(1)
  })
})

describe('page text', () => {
  const word = (text: string, x: number, y: number) => ({ text, x, y, w: 0.1, h: 0.02 })

  it('stores a page with its words and reloads it', () => {
    readingStateRepo.savePages(
      1,
      [{ page: 1, words: [word('hello', 0.1, 0.1), word('world', 0.3, 0.1)] }],
      { now },
    )
    const page = readingStateRepo.getPage(1, 1)
    expect(page?.text).toBe('hello world')
    expect(page?.words).toHaveLength(2)
    expect(page?.state).toBe('text')
    expect(page?.confidence).toBe(1)
  })

  it('marks a scanned page as image only', () => {
    readingStateRepo.savePages(1, [{ page: 2, words: [] }], { now })
    const page = readingStateRepo.getPage(1, 2)
    expect(page?.state).toBe('image-only')
    expect(page?.words).toEqual([])
  })

  it('marks a layer that extracts as garbage as unreliable', () => {
    readingStateRepo.savePages(1, [{ page: 3, words: [word('\ufffd\ufffd\u0001', 0.1, 0.1)] }], {
      now,
    })
    expect(readingStateRepo.getPage(1, 3)?.state).toBe('unreliable')
  })

  it('replaces a page on re-extraction instead of growing a history', () => {
    readingStateRepo.savePages(1, [{ page: 1, words: [word('old', 0.1, 0.1)] }], { now })
    readingStateRepo.savePages(1, [{ page: 1, words: [word('new', 0.1, 0.1)] }], { now: later(5) })
    expect(readingStateRepo.listPages(1)).toHaveLength(1)
    expect(readingStateRepo.getPage(1, 1)?.text).toBe('new')
    expect(readingStateRepo.getPage(1, 1)?.state).toBe('text')
  })

  it('lists pages in page order and hides other documents', () => {
    readingStateRepo.savePages(1, [
      { page: 3, words: [word('three', 0.1, 0.1)] },
      { page: 1, words: [word('one', 0.1, 0.1)] },
    ])
    readingStateRepo.savePages(2, [{ page: 1, words: [word('other', 0.1, 0.1)] }])
    expect(readingStateRepo.listPages(1).map((p) => p.page)).toEqual([1, 3])
    expect(readingStateRepo.listPages(2).map((p) => p.text)).toEqual(['other'])
  })
})

describe('document outline', () => {
  it('has no outline before one is stored', () => {
    expect(readingStateRepo.getOutline(1)).toBeNull()
  })

  it('stores the tree with its page count and reloads it', () => {
    readingStateRepo.saveOutline(
      {
        documentId: 1,
        nodes: [
          { title: 'One', page: 1, children: [{ title: 'One A', page: 2 }] },
          { title: 'Broken' },
        ],
        pageCount: 12,
      },
      { now },
    )
    const stored = readingStateRepo.getOutline(1)
    expect(stored?.pageCount).toBe(12)
    expect(stored?.nodes).toHaveLength(2)
    expect(stored?.nodes[0]?.children?.[0]?.title).toBe('One A')
    expect(stored?.nodes[1]?.page).toBeUndefined()
  })

  it('replaces the tree on re-ingest instead of stacking a second one', () => {
    readingStateRepo.saveOutline({ documentId: 1, nodes: [{ title: 'Old', page: 1 }] }, { now })
    readingStateRepo.saveOutline(
      { documentId: 1, nodes: [{ title: 'New', page: 3 }], pageCount: 9 },
      { now: later(5) },
    )
    const stored = readingStateRepo.getOutline(1)
    expect(stored?.nodes).toHaveLength(1)
    expect(stored?.nodes[0]?.title).toBe('New')
  })

  it('keeps documents apart', () => {
    readingStateRepo.saveOutline({ documentId: 1, nodes: [{ title: 'One', page: 1 }] })
    expect(readingStateRepo.getOutline(2)).toBeNull()
  })
})
