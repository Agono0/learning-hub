/**
 * The effective role read from storage (spec 11 PRM-004 rules 1-6, PRM-006).
 *
 * The resolver itself is tested as a pure function in `packages/core`. This suite is about the
 * thing that was missing: rows that can carry a role, a scope, a deny and an expiry, and the one
 * reader that turns them into the resolver's input.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  addPageWorkspaceMember,
  getPageGrant,
  initDb,
  getOwnerActorId,
  issuePairing,
  pageAccessFor,
  pageAncestorIds,
  pageShareGrants,
  pageWorkspaces,
  redeemPairing,
  setDb,
  setPageGrant,
  workspacePages,
  type LearningHubDB,
} from '../src/index'

const WS = 'ws-page-1'
const ROOT = 'page-root'
const CHILD = 'page-child'
const GRANDCHILD = 'page-grandchild'
const OTHER = 'page-other'
const MEMBER = 'actor-member'

let db: LearningHubDB

function page(id: string, parentId: string | null, deletedAt: number | null = null) {
  db.insert(workspacePages)
    .values({
      id,
      workspaceId: WS,
      parentId,
      kind: 'doc',
      title: `Page ${id}`,
      icon: null,
      cover: null,
      properties: {},
      position: 'a',
      locked: false,
      createdAt: 1000,
      updatedAt: 1000,
      deletedAt,
      deletedRootId: null,
    })
    .run()
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-page-access-')), 'a.db') })
  setDb(db)
  db.insert(pageWorkspaces).values({ id: WS, name: 'Shared', createdAt: 1000 }).run()
  page(ROOT, null)
  page(CHILD, ROOT)
  page(GRANDCHILD, CHILD)
  page(OTHER, null)
})

describe('the ancestor chain', () => {
  it('walks to the root, nearest first', () => {
    expect(pageAncestorIds(GRANDCHILD, WS, { db })).toEqual([CHILD, ROOT])
    expect(pageAncestorIds(ROOT, WS, { db })).toEqual([])
  })

  it('stops at a page in another workspace rather than following its id', () => {
    expect(pageAncestorIds(CHILD, 'ws-other', { db })).toEqual([])
  })
})

describe('the workspace scope', () => {
  it('gives a member the role their seat carries when no grant names them', () => {
    addPageWorkspaceMember(
      { workspaceId: WS, principalId: 'actor-viewer', role: 'viewer' },
      { db, now: 10 },
    )
    const access = pageAccessFor(
      { pageId: OTHER, workspaceId: WS, principalId: 'actor-viewer' },
      { db },
    )
    expect(access).toMatchObject({ role: 'viewer', source: 'workspace', denied: false })
  })

  it('gives nothing to a principal with no seat in the page workspace', () => {
    const access = pageAccessFor(
      { pageId: OTHER, workspaceId: WS, principalId: 'actor-stranger' },
      { db },
    )
    expect(access).toMatchObject({ role: null, source: 'none', denied: false })
  })
})

describe('the page scope', () => {
  it('raises a member above their workspace role', () => {
    addPageWorkspaceMember(
      { workspaceId: WS, principalId: MEMBER, role: 'viewer' },
      { db, now: 11 },
    )
    setPageGrant({ pageId: CHILD, principalId: MEMBER, level: 'edit' }, { db, now: 12 })
    const access = pageAccessFor({ pageId: CHILD, workspaceId: WS, principalId: MEMBER }, { db })
    expect(access).toMatchObject({ role: 'editor', source: 'page' })
  })

  it('lowers a member below their workspace role on one page only', () => {
    setPageGrant({ pageId: CHILD, principalId: MEMBER, level: 'view' }, { db, now: 13 })
    expect(
      pageAccessFor({ pageId: CHILD, workspaceId: WS, principalId: MEMBER }, { db }),
    ).toMatchObject({ role: 'viewer', source: 'page' })
    expect(
      pageAccessFor({ pageId: OTHER, workspaceId: WS, principalId: MEMBER }, { db }),
    ).toMatchObject({ role: 'viewer', source: 'workspace' })
  })

  it('stores admin for the dialog level full, never owner', () => {
    setPageGrant({ pageId: OTHER, principalId: MEMBER, level: 'full' }, { db, now: 14 })
    expect(getPageGrant({ pageId: OTHER, principalId: MEMBER }, { db })?.role).toBe('admin')
    expect(
      pageAccessFor({ pageId: OTHER, workspaceId: WS, principalId: MEMBER }, { db }),
    ).toMatchObject({ role: 'admin', source: 'page' })
  })
})

describe('the deny row', () => {
  it('beats the workspace role the principal would otherwise hold', () => {
    addPageWorkspaceMember(
      { workspaceId: WS, principalId: 'actor-denied', role: 'editor' },
      { db, now: 20 },
    )
    setPageGrant(
      { pageId: GRANDCHILD, principalId: 'actor-denied', level: 'view', effect: 'deny' },
      { db, now: 21 },
    )
    const access = pageAccessFor(
      { pageId: GRANDCHILD, workspaceId: WS, principalId: 'actor-denied' },
      { db },
    )
    expect(access).toMatchObject({ role: null, source: 'page', denied: true })
  })

  it('does not reach a page the deny was not written on', () => {
    expect(
      pageAccessFor({ pageId: CHILD, workspaceId: WS, principalId: 'actor-denied' }, { db }),
    ).toMatchObject({ role: 'editor', source: 'workspace' })
  })
})

describe('the tree scope', () => {
  it('carries a grant on an ancestor down to its descendants', () => {
    setPageGrant(
      { pageId: ROOT, principalId: MEMBER, level: 'comment', scope: 'tree' },
      { db, now: 30 },
    )
    // The page's own grant on CHILD is nearer, so it still decides there.
    expect(
      pageAccessFor({ pageId: CHILD, workspaceId: WS, principalId: MEMBER }, { db }),
    ).toMatchObject({ role: 'viewer', source: 'page' })
    expect(
      pageAccessFor({ pageId: GRANDCHILD, workspaceId: WS, principalId: MEMBER }, { db }),
    ).toMatchObject({ role: 'commenter', source: 'tree' })
  })
})

describe('the install owner', () => {
  it('is never denied, even by a row that predates the write-time guard', () => {
    const issued = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db })
    const redeemed = redeemPairing(
      { secret: issued.secret, kind: 'browser', deviceLabel: 'test' },
      { db },
    )
    if (!redeemed.ok) throw new Error('owner pairing failed')
    const owner = getOwnerActorId({ db })
    expect(owner).not.toBeNull()
    // Written straight to the table: the guard in `setPageGrant` refuses this, and a row that
    // arrived another way must still not lock the owner out.
    db.insert(pageShareGrants)
      .values({
        pageId: OTHER,
        principalId: owner!,
        level: 'view',
        role: 'viewer',
        scope: 'page',
        effect: 'deny',
        principalKind: 'user',
        expiresAt: null,
        createdAt: 40,
      })
      .run()
    expect(
      pageAccessFor({ pageId: OTHER, workspaceId: WS, principalId: owner! }, { db }),
    ).toMatchObject({ role: 'owner', source: 'workspace', denied: false })
  })

  it('cannot be denied at write time either', () => {
    const owner = getOwnerActorId({ db })!
    expect(() =>
      setPageGrant(
        { pageId: CHILD, principalId: owner, level: 'view', effect: 'deny' },
        { db, now: 41 },
      ),
    ).toThrow('The install owner cannot be denied a page')
  })
})

describe('the read-time guards', () => {
  it('ignores an expired grant without a cleanup job', () => {
    setPageGrant(
      { pageId: OTHER, principalId: MEMBER, level: 'edit', expiresAt: 500 },
      { db, now: 31 },
    )
    expect(
      pageAccessFor({ pageId: OTHER, workspaceId: WS, principalId: MEMBER, nowMs: 600 }, { db }),
    ).toMatchObject({ role: 'viewer', source: 'workspace' })
  })

  it('ignores a grant that names a page in the trash', () => {
    page('page-trashed', null, 2000)
    setPageGrant({ pageId: 'page-trashed', principalId: MEMBER, level: 'edit' }, { db, now: 32 })
    expect(
      pageAccessFor({ pageId: 'page-trashed', workspaceId: WS, principalId: MEMBER }, { db }),
    ).toMatchObject({ role: 'viewer', source: 'workspace' })
  })

  it('answers no access for a page that is not in this workspace', () => {
    expect(
      pageAccessFor({ pageId: 'page-nope', workspaceId: WS, principalId: MEMBER }, { db }),
    ).toMatchObject({ role: null, source: 'none' })
  })
})

describe('a grant that carries an end time', () => {
  it('grants until its end and stops granting at it', () => {
    const endsAt = 5_000
    setPageGrant(
      { pageId: CHILD, principalId: 'actor-temporary', level: 'edit', expiresAt: endsAt },
      { db, now: 1 },
    )
    expect(
      pageAccessFor(
        { pageId: CHILD, workspaceId: WS, principalId: 'actor-temporary', nowMs: endsAt - 1 },
        { db },
      ),
    ).toMatchObject({ role: 'editor', source: 'page' })
    expect(
      pageAccessFor(
        { pageId: CHILD, workspaceId: WS, principalId: 'actor-temporary', nowMs: endsAt },
        { db },
      ),
    ).toMatchObject({ role: null })
  })
})
