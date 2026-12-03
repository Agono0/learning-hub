/**
 * The page panel's backlink list asks the same question every other link surface asks: which pages
 * point here that this reader may open (KNW-160, PRM-037 rule 1).
 *
 * The panel reads `storedPageBacklinks`, a different table from the link index, and it used to
 * answer a wider question than the rest of the product: a page that linked to itself, a link
 * written in a trashed page, one row per occurrence of the same link, and - the one that mattered -
 * the title and id of a source page the reader was never allowed to open. This suite pins all four
 * rules on the stored rows, and pins that the reader is what decides, not the data: the same page
 * read with no reader still returns every live source.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  addPageWorkspaceMember,
  getStoredPage,
  initDb,
  pageWorkspaces,
  setDb,
  setPageGrant,
  storedPageBacklinks,
  workspacePageLinks,
  workspacePages,
  type LearningHubDB,
} from '../src/index'

const WS = 'ws-backlink-panel'
const OTHER_WS = 'ws-elsewhere'
const TARGET = 'page-target'
const ALPHA = 'page-alpha'
const BETA = 'page-beta'
const HIDDEN = 'page-secret'
const TRASHED = 'page-trashed'
const ELSEWHERE = 'page-elsewhere'
const MEMBER = 'actor-member'
const FULL_MEMBER = 'actor-full-member'
const STRANGER = 'actor-stranger'

let db: LearningHubDB

function page(
  id: string,
  title: string,
  opts: { workspaceId?: string; deletedAt?: number | null } = {},
) {
  db.insert(workspacePages)
    .values({
      id,
      workspaceId: opts.workspaceId ?? WS,
      parentId: null,
      kind: 'doc',
      title,
      icon: null,
      cover: null,
      properties: {},
      position: 'a',
      locked: false,
      createdAt: 1000,
      updatedAt: 1000,
      deletedAt: opts.deletedAt ?? null,
      deletedRootId: null,
    })
    .run()
}

function link(source: string, blockId: string, occurrence: number, target = TARGET) {
  db.insert(workspacePageLinks)
    .values({
      sourcePageId: source,
      sourceBlockId: blockId,
      occurrence,
      targetPageId: target,
      targetBlockId: null,
      kind: 'page',
      rawTarget: 'Target',
      targetHeading: null,
      isEmbed: false,
    })
    .run()
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-backlink-panel-')), 'p.db') })
  setDb(db)
  db.insert(pageWorkspaces).values({ id: WS, name: 'Shared', createdAt: 1000 }).run()
  db.insert(pageWorkspaces).values({ id: OTHER_WS, name: 'Elsewhere', createdAt: 1000 }).run()
  page(TARGET, 'Target')
  page(ALPHA, 'Alpha note')
  page(BETA, 'Beta note')
  page(HIDDEN, 'Salary review')
  page(TRASHED, 'Old draft', { deletedAt: 2000 })
  page(ELSEWHERE, 'Other vault note', { workspaceId: OTHER_WS })

  // The same source page links to the target twice: one backlink, not two.
  link(ALPHA, 'block-a1', 0)
  link(ALPHA, 'block-a2', 0)
  link(BETA, 'block-b1', 0)
  link(HIDDEN, 'block-h1', 0)
  link(TRASHED, 'block-t1', 0)
  // A page that links to itself is not one of its own backlinks.
  link(TARGET, 'block-self', 0, TARGET)
  // A link written in another workspace never reaches this page's panel.
  link(ELSEWHERE, 'block-x1', 0)

  // Two seats and one deny row: the reader path is the resolver's, not the workspace role's.
  addPageWorkspaceMember({ workspaceId: WS, principalId: MEMBER, role: 'viewer' }, { db, now: 10 })
  addPageWorkspaceMember(
    { workspaceId: WS, principalId: FULL_MEMBER, role: 'viewer' },
    { db, now: 10 },
  )
  setPageGrant(
    { pageId: HIDDEN, principalId: MEMBER, level: 'view', effect: 'deny' },
    { db, now: 11 },
  )
})

describe('the page panel backlink list', () => {
  it('names a source page once, in title order, however many times it links here', () => {
    const rows = storedPageBacklinks(TARGET, WS, db)
    expect(rows.map((row) => row.title)).toEqual(['Alpha note', 'Beta note', 'Salary review'])
    expect(rows.map((row) => row.sourcePageId)).toEqual([ALPHA, BETA, HIDDEN])
    // The kept row still says where the first link was written.
    expect(rows[0]!.sourceBlockId).toBe('block-a1')
    expect(rows[0]!.occurrence).toBe(0)
  })

  it('leaves out the page linking to itself and the link written in a trashed page', () => {
    const ids = storedPageBacklinks(TARGET, WS, db).map((row) => row.sourcePageId)
    expect(ids).not.toContain(TARGET)
    expect(ids).not.toContain(TRASHED)
  })

  it('leaves out a link written in another workspace', () => {
    const ids = storedPageBacklinks(TARGET, WS, db).map((row) => row.sourcePageId)
    expect(ids).not.toContain(ELSEWHERE)
  })

  it('drops the source page this reader is denied, and carries neither its id nor its title', () => {
    const rows = storedPageBacklinks(TARGET, WS, db, { readerId: MEMBER })
    expect(rows.map((row) => row.sourcePageId)).toEqual([ALPHA, BETA])
    const serialized = JSON.stringify(rows)
    expect(serialized).not.toContain(HIDDEN)
    expect(serialized).not.toContain('Salary review')
  })

  it('gives a reader with no seat in the workspace nothing at all', () => {
    expect(storedPageBacklinks(TARGET, WS, db, { readerId: STRANGER })).toEqual([])
  })

  it('is the reader that filters, not the data: a second seat with no deny row still sees every live source', () => {
    expect(storedPageBacklinks(TARGET, WS, db)).toHaveLength(3)
    expect(storedPageBacklinks(TARGET, WS, db, { readerId: MEMBER })).toHaveLength(2)
    expect(storedPageBacklinks(TARGET, WS, db, { readerId: FULL_MEMBER })).toHaveLength(3)
  })

  it('reads the same list through the page the panel actually loads', () => {
    const detail = getStoredPage(TARGET, WS, db, { readerId: MEMBER })
    expect(detail.backlinks.map((row) => row.title)).toEqual(['Alpha note', 'Beta note'])
    expect(JSON.stringify(detail.backlinks)).not.toContain('Salary review')
    // No reader and no opt-in: the list is empty, never the raw rows.
    expect(getStoredPage(TARGET, WS, db).backlinks).toEqual([])
    // An export that answers nobody opts in to the stored rows.
    expect(getStoredPage(TARGET, WS, db, { unfilteredBacklinks: true }).backlinks).toHaveLength(3)
  })
})

describe('a workspace with no grant row at all', () => {
  const PLAIN = 'ws-plain'
  const VIEWER = 'actor-plain-viewer'

  beforeAll(() => {
    db.insert(pageWorkspaces).values({ id: PLAIN, name: 'Plain', createdAt: 1000 }).run()
    page('plain-target', 'Plain target', { workspaceId: PLAIN })
    page('plain-source', 'Plain source', { workspaceId: PLAIN })
    link('plain-source', 'block-p1', 0, 'plain-target')
    addPageWorkspaceMember(
      { workspaceId: PLAIN, principalId: VIEWER, role: 'viewer' },
      { db, now: 20 },
    )
  })

  it('answers a member from the workspace role, without asking the resolver per page', () => {
    const rows = storedPageBacklinks('plain-target', PLAIN, db, { readerId: VIEWER })
    expect(rows.map((row) => row.sourcePageId)).toEqual(['plain-source'])
  })

  it('still gives a principal with no seat nothing, because no grant can give them one', () => {
    expect(storedPageBacklinks('plain-target', PLAIN, db, { readerId: STRANGER })).toEqual([])
  })
})
