/**
 * A published site's search over the files attached to its pages (NAV-002, COL-120).
 *
 * The site index was built from page bodies only, so a handout attached to a page was invisible on
 * the one surface a reader is most likely to look for it. These tests hold the three rules that
 * make carrying it safe:
 *
 *  - the file's text is indexed as its own document, pointing at the page and the block it is
 *    shown in, and it does not count as a page when the site decides whether to offer search;
 *  - a file carries the exact rule of the page it came from, and a rule that tightens reaches the
 *    file in the same write, so a visitor never sees a file the page keeps back;
 *  - a page that leaves the site takes its file rows with it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { and, eq } from 'drizzle-orm'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { searchSite, siteSlug } from '@learning-hub/core/sites'
import { embedMarkdown } from '@learning-hub/core/vault/embeds'
import {
  createPageWorkspace,
  createStoredPage,
  initDb,
  pageSearchIndex,
  reindexPage,
  searchIndex,
  siteNavRepo,
  sitePages,
  siteSearchDocs,
  sites,
  storeWorkspaceFile,
  updateStoredPage,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const siteId = 'site_search_attachments'
let workspaceId = ''
let pageId = ''
let blockId = ''
let pageSlugValue = ''

const PAGE_TITLE = 'Week three reading'
const FILE_WORD = 'mitochondrion'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-site-files-')), 'db.sqlite') })
})

beforeEach(() => {
  db.delete(siteSearchDocs).run()
  db.delete(sitePages).run()
  db.delete(sites).run()
  const workspace = createPageWorkspace('Site files', db)
  workspaceId = workspace.id
  const file = storeWorkspaceFile(
    workspaceId,
    {
      name: 'week-3-handout.txt',
      bytes: new TextEncoder().encode(
        `Handout for week three.\n\nThe ${FILE_WORD} is the powerhouse of the cell.`,
      ),
    },
    db,
  )
  const page = createStoredPage(
    {
      workspaceId,
      title: PAGE_TITLE,
      markdown: `Reading notes for week three.\n\n${embedMarkdown(file.id, 'handout')}`,
    },
    db,
  )
  pageId = page.id
  // The page write path indexes the file it embeds; that row is what the site index reads.
  reindexPage({ pageId, workspaceId, nowMs: 1 }, db)
  const attachmentRow = db
    .select()
    .from(pageSearchIndex)
    .all()
    .find((row) => row.kind === 'attachment' && row.pageId === page.id)
  if (!attachmentRow) throw new Error('the page did not index the file it embeds')
  blockId = attachmentRow.blockId
  db.insert(sites)
    .values({
      id: siteId,
      workspaceId,
      rootPageId: pageId,
      title: 'Week three',
      createdAt: 1,
      updatedAt: 1,
    })
    .run()
  db.insert(sitePages).values({ siteId, pageId, position: 0 }).run()
  pageSlugValue = siteSlug(PAGE_TITLE, pageId)
})

/** The stored page row, which is where the page's own access rule lives. */
function storedPageRule(): string | null {
  return (
    db
      .select()
      .from(siteSearchDocs)
      .where(and(eq(siteSearchDocs.siteId, siteId), eq(siteSearchDocs.slug, pageSlugValue)))
      .get()?.accessRule ?? null
  )
}

function attachmentDoc() {
  return siteNavRepo.listSearchDocs(siteId, db).find((doc) => doc.kind === 'attachment')
}

describe('the site index carries attached file text (NAV-002)', () => {
  it('indexes the file as its own document pointing at the page and the block', () => {
    expect(siteNavRepo.rebuildSearchIndex(siteId, 10, db)).toBe(1)
    expect(siteNavRepo.siteSearchCounts(siteId, db)).toEqual({ pageCount: 1, attachmentCount: 1 })

    const doc = attachmentDoc()
    expect(doc).toBeDefined()
    expect(doc?.pageSlug).toBe(pageSlugValue)
    expect(doc?.anchor).toBe(blockId)
    expect(doc?.attachmentName).toBe('week-3-handout.txt')
    expect(doc?.body).toContain(FILE_WORD)
    // The page's own document is still one row, and it does not hold the file's words.
    const page = siteNavRepo.listSearchDocs(siteId, db).find((entry) => entry.kind !== 'attachment')
    expect(page?.body).not.toContain(FILE_WORD)
  })

  it('finds the file by a word inside it, ranked below a page that talks about it', () => {
    siteNavRepo.rebuildSearchIndex(siteId, 10, db)
    const docs = siteNavRepo.listSearchDocs(siteId, db)

    const insideFile = searchSite(docs, FILE_WORD)
    expect(insideFile.results.map((hit) => hit.kind)).toEqual(['attachment'])
    expect(insideFile.results[0]?.pageSlug).toBe(pageSlugValue)
    expect(insideFile.results[0]?.anchor).toBe(blockId)
    expect(insideFile.counts).toEqual({ page: 0, attachment: 1, total: 1 })

    // A word in the page body and in the file: the page answers first, then its file.
    const both = searchSite(docs, 'week three')
    expect(both.results[0]?.kind).toBe('page')
    expect(both.results.slice(1).every((hit) => hit.kind === 'attachment')).toBe(true)
  })

  it('narrows to one kind and reports what it left out', () => {
    siteNavRepo.rebuildSearchIndex(siteId, 10, db)
    const docs = siteNavRepo.listSearchDocs(siteId, db)

    const filesOnly = searchSite(docs, 'week three', { kinds: ['attachment'] })
    expect(filesOnly.results.every((hit) => hit.kind === 'attachment')).toBe(true)
    expect(filesOnly.counts.page).toBe(0)

    const oneAtATime = searchSite(docs, 'week three', { limit: 1 })
    expect(oneAtATime.results).toHaveLength(1)
    expect(oneAtATime.truncated).toBe(true)
    expect(oneAtATime.counts.total).toBeGreaterThan(1)
  })
})

describe('a file carries its page rule (NAV-002 rule 2)', () => {
  it('copies the page rule onto the file and carries a tightened rule in the same write', () => {
    siteNavRepo.rebuildSearchIndex(siteId, 10, db)
    // No page-level rule exists yet, so both start open: the file never gets a default of its own.
    expect(storedPageRule()).toBeNull()
    expect(attachmentDoc()?.accessRule).toBeNull()

    // The page rule tightens (the shape PUB-022 will write).
    db.update(siteSearchDocs)
      .set({ accessRule: 'owners-only' })
      .where(and(eq(siteSearchDocs.siteId, siteId), eq(siteSearchDocs.slug, pageSlugValue)))
      .run()

    siteNavRepo.rebuildSearchIndex(siteId, 11, db)
    expect(storedPageRule()).toBe('owners-only')
    expect(attachmentDoc()?.accessRule).toBe('owners-only')

    // A visitor who satisfies no rule gets neither the page nor its file.
    const docs = siteNavRepo.listSearchDocs(siteId, db)
    const visitor = searchSite(docs, FILE_WORD, { canAccess: () => false })
    expect(visitor.results).toEqual([])
  })

  it('drops the file rows when the page leaves the site', () => {
    siteNavRepo.rebuildSearchIndex(siteId, 10, db)
    expect(attachmentDoc()).toBeDefined()

    db.delete(sitePages).where(eq(sitePages.pageId, pageId)).run()
    expect(siteNavRepo.rebuildSearchIndex(siteId, 11, db)).toBe(0)
    expect(siteNavRepo.siteSearchCounts(siteId, db)).toEqual({ pageCount: 0, attachmentCount: 0 })
  })
})

describe('the workspace index matches Arabic the same way the site search does (rule 6)', () => {
  it('finds a marked word from a query typed without marks, and the other way round', () => {
    const arabicPage = createStoredPage(
      {
        workspaceId,
        title: 'درس',
        markdown: 'التَّعْلِيم هو الطريق.',
      },
      db,
    ).id
    reindexPage({ pageId: arabicPage, workspaceId, nowMs: 2 }, db)

    const bare = searchIndex({ workspaceId, query: 'التعليم' }, db)
    expect(bare.map((row) => row.pageId)).toContain(arabicPage)

    const marked = searchIndex({ workspaceId, query: 'التَّعْلِيم' }, db)
    expect(marked.map((row) => row.pageId)).toContain(arabicPage)

    // A different word is still not a match, so the normalization is not matching everything.
    expect(searchIndex({ workspaceId, query: 'الرياضيات' }, db)).toEqual([])
  })
})

describe('the index follows a page edited after it was published (NAV-002 rule 8)', () => {
  it('answers from what the page reads now, not from what it read at the last publish', () => {
    siteNavRepo.rebuildSearchIndex(siteId, 10, db)
    expect(siteNavRepo.searchIndexIsFresh(siteId, db)).toBe(true)
    expect(
      siteNavRepo.listSearchDocs(siteId, db).some((doc) => doc.body.includes('Reading notes')),
    ).toBe(true)

    updateStoredPage(pageId, workspaceId, { markdown: 'Revised notes.\n\nA quokka appears.' }, db)

    // The page changed under the index, and the index knows it before anyone searches.
    expect(siteNavRepo.searchIndexIsFresh(siteId, db)).toBe(false)
    expect(siteNavRepo.ensureSearchIndexFresh(siteId, 20, db)).toBe(true)

    const docs = siteNavRepo.listSearchDocs(siteId, db)
    expect(docs.some((doc) => doc.body.includes('quokka'))).toBe(true)
    expect(docs.some((doc) => doc.body.includes('Reading notes for week three'))).toBe(false)
  })

  it('does not rewrite an index that already matches the pages', () => {
    siteNavRepo.rebuildSearchIndex(siteId, 10, db)
    expect(siteNavRepo.ensureSearchIndexFresh(siteId, 20, db)).toBe(false)
    expect(siteNavRepo.searchIndexIsFresh(siteId, db)).toBe(true)
  })
})

describe('the index says what it holds and when it last read the pages (NAV-002 rule 8)', () => {
  it('reports pages, files and the newest write, and reads null on a site it never indexed', () => {
    expect(siteNavRepo.siteIndexSummary(siteId, db)).toEqual({
      pageCount: 0,
      attachmentCount: 0,
      lastIndexedAt: null,
    })

    siteNavRepo.rebuildSearchIndex(siteId, 10, db)
    expect(siteNavRepo.siteIndexSummary(siteId, db)).toEqual({
      pageCount: 1,
      attachmentCount: 1,
      lastIndexedAt: 10,
    })

    // A rebuild at a later time moves the stamp without changing what it holds.
    siteNavRepo.rebuildSearchIndex(siteId, 25, db)
    expect(siteNavRepo.siteIndexSummary(siteId, db)).toEqual({
      pageCount: 1,
      attachmentCount: 1,
      lastIndexedAt: 25,
    })
  })
})
