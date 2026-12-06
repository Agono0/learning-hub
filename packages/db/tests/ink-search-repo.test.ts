/** Migration 665 and the rows the library search reads (SRCH-1, spec 18/17 LSR-005, LSR-008). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMigrationContext } from '../src/migrations'
import { inkPagesMigration } from '../src/migrations/385-ink-pages'
import { inkSearchMigration } from '../src/migrations/665-ink-search'
import { getRawDb, initDb, setDb, type LearningHubDB } from '../src/index'
import { savePage } from '../src/repos/ink'
import * as inkSearch from '../src/repos/ink-search'
import { listSearchableDocuments, listSearchableHighlights } from '../src/repos/library-search'
import { highlights, inkPages, sources } from '../src/schema'

/** The install's own workspace: every row these tests write is 'local' (716's default). */
const WS = 'local'

let db: LearningHubDB
const now = new Date('2026-12-01T09:00:00Z')
const rec = (pageNo: number, text = 'the derivative of x') => ({
  ownerType: 'note',
  ownerId: 'n1',
  pageNo,
  text,
  confidence: 0.92,
  modelVersion: 'm1',
})

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'ink-search-')), 'db.sqlite') })
  setDb(db)
  inkPagesMigration.up(createMigrationContext(getRawDb()))
  inkSearchMigration.up(createMigrationContext(getRawDb()))
  inkSearchMigration.up(createMigrationContext(getRawDb()))
  for (const pageNo of [0, 1]) {
    savePage(
      { ownerType: 'note', ownerId: 'n1', pageNo, width: 100, height: 100, authorId: 'u' },
      { now },
    )
  }
})

describe('handwriting in search', () => {
  it('stores nothing for a notebook the reader did not turn on', () => {
    expect(inkSearch.saveRecognizedPage(rec(0))).toEqual({ ok: false, reason: 'not-opted-in' })
    expect(inkSearch.listSearchableInk()).toEqual([])
  })

  it('stores recognized text once opted in, and a re-run replaces it', () => {
    inkSearch.setInkSearchOptIn({ ownerType: 'note', ownerId: 'n1', enabled: true })
    expect(inkSearch.saveRecognizedPage(rec(0))).toEqual({ ok: true, replaced: false })
    expect(inkSearch.saveRecognizedPage(rec(0, 'a new reading'))).toEqual({
      ok: true,
      replaced: true,
    })
    const rows = inkSearch.listSearchableInk()
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ pageId: 'note:n1:0', text: 'a new reading' })
  })

  it('refuses empty text and a page that does not exist', () => {
    inkSearch.setInkSearchOptIn({ ownerType: 'note', ownerId: 'n1', enabled: true })
    expect(inkSearch.saveRecognizedPage(rec(0, '   '))).toEqual({ ok: false, reason: 'empty-text' })
    expect(inkSearch.saveRecognizedPage(rec(9))).toEqual({ ok: false, reason: 'no-such-page' })
  })

  it('counts the pages that were not searched', () => {
    inkSearch.setInkSearchOptIn({ ownerType: 'note', ownerId: 'n1', enabled: true })
    inkSearch.saveRecognizedPage(rec(0))
    expect(inkSearch.inkPagesUnrecognized()).toBe(1)
    expect(inkSearch.listInkOwners()).toEqual([
      { ownerType: 'note', ownerId: 'n1', pages: 2, recognized: 1, optedIn: true },
    ])
  })

  it('deletes the recognized text when the notebook is turned off, and keeps the ink', () => {
    inkSearch.setInkSearchOptIn({ ownerType: 'note', ownerId: 'n1', enabled: true })
    inkSearch.saveRecognizedPage(rec(0))
    expect(
      inkSearch.setInkSearchOptIn({ ownerType: 'note', ownerId: 'n1', enabled: false }),
    ).toEqual({
      enabled: false,
      deletedText: 1,
    })
    expect(inkSearch.listSearchableInk()).toEqual([])
    expect(db.select().from(inkPages).all()).toHaveLength(2)
  })

  it('drops the text of a page that is gone', () => {
    inkSearch.setInkSearchOptIn({ ownerType: 'note', ownerId: 'n1', enabled: true })
    inkSearch.saveRecognizedPage(rec(1))
    getRawDb().exec(`DELETE FROM ink_pages WHERE page_key = 'note:n1:1'`)
    expect(inkSearch.listSearchableInk()).toEqual([])
    expect(getRawDb().prepare('SELECT count(*) AS n FROM ink_recognized_pages').get()).toEqual({
      n: 0,
    })
  })
})

describe('documents and highlights', () => {
  it('lists documents and highlights with their note and triage state', () => {
    const src = db
      .insert(sources)
      .values({ kind: 'article', title: 'Memory', content: 'body text' })
      .returning()
      .get()
    db.insert(highlights)
      .values({ sourceId: src.id, text: 'a quote', note: 'my note', triaged: 1 })
      .run()
    expect(listSearchableDocuments({ workspaceId: WS })[0]).toMatchObject({
      title: 'Memory',
      body: 'body text',
      kind: 'article',
      author: null,
    })
    expect(listSearchableHighlights({ workspaceId: WS })[0]).toMatchObject({
      documentTitle: 'Memory',
      text: 'a quote',
      note: 'my note',
      triaged: 1,
    })
  })
})
