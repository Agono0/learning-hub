/**
 * Site navigation, redirect, search-index and not-found storage (spec 14.11 NAV-001 to NAV-005):
 *
 *  - the stored menu round-trips in stored order, and a refused save leaves it untouched
 *  - a second rename ends with one redirect holding the final target
 *  - the index holds published pages only, and a page removed from the site leaves it on rebuild
 *  - the not-found text round-trips and updates in place
 */
import { and, eq } from 'drizzle-orm'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  createPageWorkspace,
  createStoredPage,
  initDb,
  siteNavItems,
  siteNavRepo,
  siteNotFoundPages,
  sitePages,
  siteRedirects,
  siteSearchDocs,
  sites,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const siteId = 'site_nav_test'
let workspaceId = ''
let pageOne = ''
let pageTwo = ''

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-sitenav-')), 'nav.db') })
})

beforeEach(() => {
  // Children before parents: every nav table references sites.id.
  db.delete(siteNavItems).run()
  db.delete(siteRedirects).run()
  db.delete(siteSearchDocs).run()
  db.delete(siteNotFoundPages).run()
  db.delete(sitePages).run()
  db.delete(sites).run()
  const workspace = createPageWorkspace('Nav shots', db)
  workspaceId = workspace.id
  pageOne = createStoredPage({ workspaceId, title: 'Welcome', markdown: '# Welcome' }, db).id
  pageTwo = createStoredPage(
    { workspaceId, title: 'Guide', markdown: '# Guide\n\nA guide body.' },
    db,
  ).id
  db.insert(sites)
    .values({
      id: siteId,
      workspaceId,
      rootPageId: pageOne,
      title: 'Nav site',
      createdAt: 1,
      updatedAt: 1,
    })
    .run()
  db.insert(sitePages).values({ siteId, pageId: pageOne, position: 0 }).run()
  db.insert(sitePages).values({ siteId, pageId: pageTwo, position: 1 }).run()
})

describe('site navigation storage (NAV-001)', () => {
  it('round-trips the stored order and refuses a third level without touching the menu', () => {
    const saved = siteNavRepo.setNavItems(
      siteId,
      'en',
      [
        { id: 'n2', parentId: null, kind: 'page', target: pageTwo, label: '', position: 2 },
        { id: 'n1', parentId: null, kind: 'page', target: pageOne, label: 'Start', position: 1 },
      ],
      db,
    )
    expect(saved.map((i) => i.id)).toEqual(['n1', 'n2'])

    expect(() =>
      siteNavRepo.setNavItems(
        siteId,
        'en',
        [
          { id: 'a', parentId: null, kind: 'group', target: null, label: 'A', position: 0 },
          { id: 'b', parentId: 'a', kind: 'group', target: null, label: 'B', position: 0 },
          { id: 'c', parentId: 'b', kind: 'page', target: pageOne, label: '', position: 0 },
        ],
        db,
      ),
    ).toThrowError(/deeper than two levels/)
    // The refused save left the stored menu as it was.
    expect(siteNavRepo.listNavItems(siteId, 'en', db).map((i) => i.id)).toEqual(['n1', 'n2'])
  })

  it('keeps a language apart and reports the items a removed page took with it', () => {
    siteNavRepo.setNavItems(
      siteId,
      'ar',
      [{ id: 'a1', parentId: null, kind: 'page', target: pageTwo, label: 'دليل', position: 1 }],
      db,
    )
    expect(siteNavRepo.listNavItems(siteId, 'ar', db)).toHaveLength(1)
    expect(siteNavRepo.listNavItems(siteId, 'en', db)).toHaveLength(0)
    const removed = siteNavRepo.removeNavItemsForPages(siteId, [pageTwo], db)
    expect(removed.map((i) => i.id)).toEqual(['a1'])
  })
})

describe('redirects storage (NAV-003)', () => {
  it('keeps one hop after a second rename and refuses a loop', () => {
    siteNavRepo.renameSitePath(siteId, { fromPath: 'old', toPath: 'middle', now: 1 }, db)
    const after = siteNavRepo.renameSitePath(
      siteId,
      { fromPath: 'middle', toPath: 'final', now: 2 },
      db,
    )
    expect(after).toHaveLength(1)
    expect(after[0]).toMatchObject({ fromPath: 'old', toPath: 'final' })
    expect(() =>
      siteNavRepo.renameSitePath(siteId, { fromPath: 'final', toPath: 'old', now: 3 }, db),
    ).toThrowError(/would loop/)
  })
})

describe('search index storage (NAV-002)', () => {
  it('indexes published pages only and drops one removed from the site on rebuild', () => {
    expect(siteNavRepo.rebuildSearchIndex(siteId, 10, db)).toBe(2)
    const docs = siteNavRepo.listSearchDocs(siteId, db)
    expect(docs.map((d) => d.title).sort()).toEqual(['Guide', 'Welcome'])

    db.delete(sitePages)
      .where(and(eq(sitePages.siteId, siteId), eq(sitePages.pageId, pageTwo)))
      .run()
    expect(siteNavRepo.rebuildSearchIndex(siteId, 11, db)).toBe(1)
    expect(siteNavRepo.listSearchDocs(siteId, db).map((d) => d.slug)).toHaveLength(1)
  })
})

describe('not-found text storage (NAV-004)', () => {
  it('round-trips and updates in place', () => {
    siteNavRepo.setNotFoundText(siteId, 'Nothing here.', 5, db)
    expect(siteNavRepo.readNotFoundText(siteId, db)).toBe('Nothing here.')
    siteNavRepo.setNotFoundText(siteId, 'Still nothing.', 6, db)
    expect(siteNavRepo.readNotFoundText(siteId, db)).toBe('Still nothing.')
  })
})
