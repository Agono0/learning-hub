/**
 * Site review markers (spec 14.4 SIT-008): what is stored per page, read for the owner's queue.
 *
 *  - a page nobody checked reads unverified with no date, never as verified
 *  - checking one stores the actor and the moment
 *  - a page's own interval is what the queue ages it against
 *  - a second site's pages never appear in the first site's marks
 */
import { eq } from 'drizzle-orm'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  createPageWorkspace,
  createStoredPage,
  initDb,
  insertPageBlock,
  pageAuditLog,
  sitePages,
  sites,
  sitesRepo,
  updateStoredPage,
  workspacePages,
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
  // The fixture's clock: both pages were last written a second before `at`, so a check dated `at`
  // is a check of the page as it stands. A test that wants an edit after the check makes one.
  for (const id of [rootId, guideId])
    db.update(workspacePages)
      .set({ updatedAt: at - 1000 })
      .where(eq(workspacePages.id, id))
      .run()
})

const markOf = (pageId: string) =>
  sitesRepo.siteReviewMarks(siteId, db).find((mark) => mark.pageId === pageId)!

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

  it('reads a checked page as owing another check once its body is saved', () => {
    sitesRepo.verifySitePage(siteId, guideId, 'actor_editor', at, db)
    expect(markOf(guideId).state).toBe('verified')
    updateStoredPage(guideId, workspaceId, { markdown: '# Guide\n\nRevised.' }, db)
    expect(markOf(guideId).state).toBe('needs_review')
    // The date stays the check's own: the row records when it was checked, not when it stopped.
    expect(markOf(guideId).verifiedAt).toBe(at)
  })

  it('reads a checked page as owing another check after a block edit too', () => {
    sitesRepo.verifySitePage(siteId, rootId, 'actor_editor', at, db)
    expect(markOf(rootId).state).toBe('verified')
    insertPageBlock(
      { id: 'blk_review_1', pageId: rootId, type: 'paragraph', text: [], now: Date.now() },
      { db },
    )
    expect(markOf(rootId).state).toBe('needs_review')
  })

  it('goes back to checked when the check comes after the edit', () => {
    updateStoredPage(guideId, workspaceId, { markdown: '# Guide, third pass' }, db)
    sitesRepo.verifySitePage(siteId, guideId, 'actor_editor', Date.now() + 1000, db)
    expect(markOf(guideId).state).toBe('verified')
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
