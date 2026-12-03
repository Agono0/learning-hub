/**
 * Site review markers (spec 14.4 SIT-008): what is stored per page, read for the owner's queue.
 *
 *  - a page nobody checked reads unverified with no date, never as verified
 *  - checking one stores the actor and the moment
 *  - a page's own interval is what the queue ages it against
 *  - a second site's pages never appear in the first site's marks
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  createPageWorkspace,
  createStoredPage,
  initDb,
  pageAuditLog,
  sitePages,
  sites,
  sitesRepo,
  type LearningHubDB,
} from '../src/index'

const at = 1_780_000_000_000

let db: LearningHubDB
let workspaceId = ''
let otherWorkspaceId = ''
const siteId = 'site_review_test'
const otherSiteId = 'site_review_other'
let rootId = ''
let guideId = ''

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-sitereview-')), 'review.db') })
})

beforeEach(() => {
  // Children before parents: every site table references sites.id.
  db.delete(pageAuditLog).run()
  db.delete(sitePages).run()
  db.delete(sites).run()
  const workspace = createPageWorkspace('Review shots', db)
  workspaceId = workspace.id
  rootId = createStoredPage({ workspaceId, title: 'Welcome', markdown: '# Welcome' }, db).id
  guideId = createStoredPage({ workspaceId, title: 'Guide', markdown: '# Guide' }, db).id
  otherWorkspaceId = createPageWorkspace('Other shots', db).id
  db.insert(sites)
    .values({
      id: siteId,
      workspaceId,
      rootPageId: rootId,
      title: 'Review site',
      createdAt: 1,
      updatedAt: 1,
    })
    .run()
  db.insert(sitePages).values({ siteId, pageId: rootId, position: 0 }).run()
  db.insert(sitePages).values({ siteId, pageId: guideId, position: 1 }).run()
})

describe('site review marks (SIT-008)', () => {
  it('reads a page nobody checked as unverified, with its own interval and its title', () => {
    const marks = sitesRepo.siteReviewMarks(siteId, db)
    expect(marks.map((m) => m.pageId)).toEqual([rootId, guideId])
    expect(marks[0]).toMatchObject({
      title: 'Welcome',
      state: 'unverified',
      verifiedAt: null,
      verifiedBy: null,
      intervalDays: 180,
    })
  })

  it('stores who checked a page and when, and the interval the queue ages it against', () => {
    sitesRepo.verifySitePage(siteId, guideId, 'actor_editor', at, db)
    sitesRepo.setReviewInterval(siteId, guideId, 30, db)
    const guide = sitesRepo.siteReviewMarks(siteId, db).find((m) => m.pageId === guideId)!
    expect(guide).toMatchObject({
      state: 'verified',
      verifiedAt: at,
      verifiedBy: 'actor_editor',
      intervalDays: 30,
    })
    const root = sitesRepo.siteReviewMarks(siteId, db).find((m) => m.pageId === rootId)!
    expect(root.state).toBe('unverified')
  })

  it('keeps one site out of another site’s marks', () => {
    const otherRoot = createStoredPage(
      { workspaceId: otherWorkspaceId, title: 'Elsewhere', markdown: '# Elsewhere' },
      db,
    ).id
    db.insert(sites)
      .values({
        id: otherSiteId,
        workspaceId: otherWorkspaceId,
        rootPageId: otherRoot,
        title: 'Other site',
        createdAt: 1,
        updatedAt: 1,
      })
      .run()
    db.insert(sitePages).values({ siteId: otherSiteId, pageId: otherRoot, position: 0 }).run()
    expect(sitesRepo.siteReviewMarks(siteId, db).map((m) => m.pageId)).toEqual([rootId, guideId])
    expect(sitesRepo.siteReviewMarks(otherSiteId, db).map((m) => m.pageId)).toEqual([otherRoot])
  })
})
