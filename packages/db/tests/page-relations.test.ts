/**
 * Related pages (spec 04.36 PGS-470 to PGS-475, migration 203): the migration, pinned relations
 * (symmetric by default, one way on request, 30 at most, removing one leaves links and tags), hidden
 * pairs per person, and the panel read from links, tags and the tree.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { getRawDb, initDb, pageWorkspaces, workspacePages, type LearningHubDB } from '../src/index'
import type { RawSqliteHandle } from '../src/index'
import { MIGRATIONS } from '../src/migrations'
import { pageRelationsMigration } from '../src/migrations/203-page-relations'
import { createMigrationContext } from '../src/migrations/runner'
import * as repo from '../src/repos/page-relations'
import { listPageAudit } from '../src/repos/page-audit'
import { noteTagIndex, workspacePageLinks } from '../src/schema'

const WS = 'WS000000000000000000000000R1'
const OTHER = 'WS000000000000000000000000R2'

describe('migration 203', () => {
  it('is registered in id order and idempotent', () => {
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids).toEqual([...ids].sort((a, b) => a - b))
    expect(ids).toContain(203)
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    pageRelationsMigration.up(ctx)
    pageRelationsMigration.up(ctx)
    for (const table of ['page_relations', 'related_hidden']) {
      const rows = raw
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
        .all(table)
      expect(rows).toHaveLength(1)
    }
  })
})

describe('related pages repository', () => {
  let db: LearningHubDB

  const addPage = (id: string, title: string, parentId: string | null = null, ws = WS) =>
    db
      .insert(workspacePages)
      .values({
        id,
        workspaceId: ws,
        parentId,
        kind: 'doc',
        title,
        properties: {},
        position: 'a0',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      })
      .run()

  const link = (source: string, target: string, block: string) =>
    db
      .insert(workspacePageLinks)
      .values({
        sourcePageId: source,
        sourceBlockId: block,
        occurrence: 0,
        targetPageId: target,
        kind: 'page',
        rawTarget: target,
      })
      .run()

  const tag = (pageId: string, name: string) =>
    db
      .insert(noteTagIndex)
      .values({ pageId, workspaceId: WS, tag: name, label: name, uses: 1, source: 'inline' })
      .run()

  const ids = (view: ReturnType<typeof repo.storedRelatedPanel>, section: string) =>
    view?.sections.find((s) => s.section === section)?.rows.map((r) => r.pageId) ?? []

  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'lh-related-'))
    db = await initDb({ path: join(dir, 'related.db') })
    pageRelationsMigration.up(createMigrationContext(getRawDb()))
    db.insert(pageWorkspaces).values({ id: WS, name: 'Test', createdAt: Date.now() }).run()
    db.insert(pageWorkspaces).values({ id: OTHER, name: 'Other', createdAt: Date.now() }).run()
    addPage('hub', 'Hub')
    addPage('in', 'Incoming')
    addPage('out', 'Outgoing')
    addPage('mate', 'Tag mate')
    addPage('kid-a', 'Kid A', 'folder')
    addPage('kid-b', 'Kid B', 'folder')
    addPage('elsewhere', 'Elsewhere', null, OTHER)
    link('in', 'hub', 'b-in')
    link('hub', 'out', 'b-out')
    link('mate', 'hub', 'b-mate')
    for (const name of ['alpha', 'beta', 'gamma']) {
      tag('hub', name)
      tag('mate', name)
    }
  })

  it('reads links, tags and the tree into the fixed sections', () => {
    const view = repo.storedRelatedPanel({ workspaceId: WS, pageId: 'hub', actorId: 'me' }, db)!
    expect(ids(view, 'linked-from').sort()).toEqual(['in', 'mate'])
    expect(ids(view, 'links-to')).toEqual(['out'])
    // `mate` already shows under linked from, so the tags section drops it and counts one duplicate.
    expect(ids(view, 'same-tags')).toEqual([])
    expect(view.pageCount).toBeGreaterThanOrEqual(3)
  })

  it('names the shared tags in the reason, two at most', () => {
    const view = repo.storedRelatedPanel({ workspaceId: WS, pageId: 'kid-a', actorId: 'me' }, db)!
    expect(ids(view, 'same-parent')).toEqual(['kid-b'])
    tag('kid-a', 'alpha')
    tag('kid-a', 'beta')
    tag('kid-a', 'gamma')
    const withTags = repo.storedRelatedPanel(
      { workspaceId: WS, pageId: 'kid-a', actorId: 'me' },
      db,
    )!
    const row = withTags.sections
      .find((s) => s.section === 'same-tags')
      ?.rows.find((r) => r.pageId === 'mate')
    expect(row?.reason).toEqual({
      key: 'related.reason.tags-more',
      vars: { tags: 'alpha, beta', count: 1 },
    })
  })

  it('pins symmetrically by default and one way on request', () => {
    expect(
      repo.pinRelation({ workspaceId: WS, pageId: 'hub', otherId: 'kid-a', actorId: 'me' }, db),
    ).toEqual({ ok: true })
    expect(
      ids(
        repo.storedRelatedPanel({ workspaceId: WS, pageId: 'kid-a', actorId: 'me' }, db),
        'pinned',
      ),
    ).toEqual(['hub'])
    expect(
      repo.pinRelation(
        { workspaceId: WS, pageId: 'hub', otherId: 'kid-b', oneWay: true, actorId: 'me' },
        db,
      ),
    ).toEqual({ ok: true })
    expect(
      ids(
        repo.storedRelatedPanel({ workspaceId: WS, pageId: 'kid-b', actorId: 'me' }, db),
        'pinned',
      ),
    ).toEqual([])
    expect(
      ids(
        repo.storedRelatedPanel({ workspaceId: WS, pageId: 'hub', actorId: 'me' }, db),
        'pinned',
      ).sort(),
    ).toEqual(['kid-a', 'kid-b'])
  })

  it('refuses a self pin, a missing or foreign page, a repeat and the 31st pin', () => {
    const pin = (otherId: string, pageId = 'hub') =>
      repo.pinRelation({ workspaceId: WS, pageId, otherId, actorId: 'me' }, db)
    expect(pin('hub')).toEqual({ ok: false, problem: 'self' })
    expect(pin('nope')).toEqual({ ok: false, problem: 'not-found' })
    expect(pin('elsewhere')).toEqual({ ok: false, problem: 'not-found' })
    expect(pin('kid-a')).toEqual({ ok: false, problem: 'exists' })
    // The reverse of a symmetric pin is the same pin.
    expect(pin('hub', 'kid-a')).toEqual({ ok: false, problem: 'exists' })
    for (let i = 0; i < 28; i++) {
      addPage(`bulk-${i}`, `Bulk ${i}`)
      expect(pin(`bulk-${i}`)).toEqual({ ok: true })
    }
    addPage('one-too-many', 'One too many')
    expect(pin('one-too-many')).toEqual({ ok: false, problem: 'limit' })
  })

  it('unpinning removes the pin only and is logged as ids', () => {
    expect(
      repo.unpinRelation({ workspaceId: WS, pageId: 'hub', otherId: 'kid-a', actorId: 'me' }, db),
    ).toBe(true)
    expect(
      repo.unpinRelation({ workspaceId: WS, pageId: 'hub', otherId: 'kid-a', actorId: 'me' }, db),
    ).toBe(false)
    const links = db.select().from(workspacePageLinks).all()
    expect(links).toHaveLength(3)
    const audit = listPageAudit('hub', {}, db)
    const details = audit.map((a) => a.detail)
    expect(details).toContain('relation.added:kid-a')
    expect(details).toContain('relation.removed:kid-a')
  })

  it('shows an unreadable pin only to the person who pinned it', () => {
    db.insert(workspacePages)
      .values({
        id: 'trashed',
        workspaceId: WS,
        kind: 'doc',
        title: 'Trashed secret',
        properties: {},
        position: 'a0',
        createdAt: 1,
        updatedAt: 1,
      })
      .run()
    repo.pinRelation({ workspaceId: WS, pageId: 'in', otherId: 'trashed', actorId: 'me' }, db)
    db.update(workspacePages)
      .set({ deletedAt: Date.now() })
      .where(eq(workspacePages.id, 'trashed'))
      .run()
    const mine = repo.storedRelatedPanel({ workspaceId: WS, pageId: 'in', actorId: 'me' }, db)!
    const row = mine.sections.find((s) => s.section === 'pinned')?.rows[0]
    expect(row?.noAccess).toBe(true)
    expect(row?.title).toBe('')
    const theirs = repo.storedRelatedPanel({ workspaceId: WS, pageId: 'in', actorId: 'other' }, db)!
    expect(ids(theirs, 'pinned')).toEqual([])
  })

  it('hides a relation per person and restores it', () => {
    const before = repo.storedRelatedPanel({ workspaceId: WS, pageId: 'hub', actorId: 'me' }, db)!
    expect(ids(before, 'linked-from')).toContain('in')
    repo.hideRelated({ workspaceId: WS, userId: 'me', pageId: 'hub', otherId: 'in' }, db)
    repo.hideRelated({ workspaceId: WS, userId: 'me', pageId: 'hub', otherId: 'in' }, db)
    const after = repo.storedRelatedPanel({ workspaceId: WS, pageId: 'hub', actorId: 'me' }, db)!
    expect(ids(after, 'linked-from')).not.toContain('in')
    const other = repo.storedRelatedPanel({ workspaceId: WS, pageId: 'hub', actorId: 'you' }, db)!
    expect(ids(other, 'linked-from')).toContain('in')
    expect(repo.listHiddenRelated({ workspaceId: WS, userId: 'me', pageId: 'hub' }, db)).toEqual([
      { pageId: 'in', title: 'Incoming', icon: null, noAccess: false },
    ])
    expect(repo.restoreRelated({ userId: 'me', pageId: 'hub', otherId: 'in' }, db)).toBe(true)
    const restored = repo.storedRelatedPanel({ workspaceId: WS, pageId: 'hub', actorId: 'me' }, db)!
    expect(ids(restored, 'linked-from')).toContain('in')
  })

  it('answers null for a page the workspace does not hold', () => {
    expect(
      repo.storedRelatedPanel({ workspaceId: WS, pageId: 'elsewhere', actorId: 'me' }, db),
    ).toBeNull()
    expect(
      repo.storedRelatedPanel({ workspaceId: WS, pageId: 'nope', actorId: 'me' }, db),
    ).toBeNull()
  })
})
