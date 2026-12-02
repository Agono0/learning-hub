/**
 * The reader's role is what decides which backlinks exist (spec 11 PRM-037 rules 1, 3 and 5).
 *
 * The core suite proves `pageBacklinks` filters a set. This suite proves the set comes from the
 * reader: two real source pages point at one page, a member of the workspace is denied one of them,
 * and the result they get contains no group, no title and no id for it - while the same read without
 * a reader still returns both, so the filter is the reader's and not the data's.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  addPageWorkspaceMember,
  initDb,
  linkIndexRows,
  linkIndexState,
  pageWorkspaces,
  setDb,
  setPageGrant,
  storedBacklinkPage,
  workspacePages,
  type LearningHubDB,
} from '../src/index'

const WS = 'ws-backlinks'
const TARGET = 'page-target'
const OPEN = 'page-open'
const HIDDEN = 'page-hidden'
const READER = 'actor-reader'

let db: LearningHubDB

function page(id: string, title: string) {
  db.insert(workspacePages)
    .values({
      id,
      workspaceId: WS,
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
      deletedAt: null,
      deletedRootId: null,
    })
    .run()
}

function link(id: string, source: string, context: string, linkType: 'link' | 'mention') {
  db.insert(linkIndexRows)
    .values({
      id,
      workspaceId: WS,
      pageId: source,
      targetKind: 'page',
      targetId: TARGET,
      linkType,
      context,
      displayText: 'Target',
      line: 1,
      contentHash: 'h',
      resolvedKind: 'page-id',
      typedTarget: 'Target',
      createdAt: 1000,
    })
    .run()
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-backlinks-')), 'b.db') })
  setDb(db)
  db.insert(pageWorkspaces).values({ id: WS, name: 'Shared', createdAt: 1000 }).run()
  page(TARGET, 'Target')
  page(OPEN, 'Open source')
  page(HIDDEN, 'Salary review')
  // A built index, so the read does not rebuild it from page bodies and drop these rows.
  db.insert(linkIndexState)
    .values({
      workspaceId: WS,
      builtAt: 1000,
      lastRunAt: 1000,
      indexVersion: 1,
      contentHashes: {},
      updatedAt: 1000,
    })
    .run()
  link('link-open', OPEN, 'see the target', 'link')
  link('link-hidden', HIDDEN, 'the target page', 'mention')
  addPageWorkspaceMember({ workspaceId: WS, principalId: READER, role: 'viewer' }, { db, now: 10 })
  setPageGrant(
    { pageId: HIDDEN, principalId: READER, level: 'view', effect: 'deny' },
    { db, now: 11 },
  )
})

describe('backlinks a reader may see', () => {
  it('returns both sources when no reader is named, so the filter is the reader and not the data', () => {
    const result = storedBacklinkPage(TARGET, WS, { db })
    expect(result.total).toBe(2)
    expect(result.items.map((item) => item.sourcePageId).sort()).toEqual([HIDDEN, OPEN])
  })

  it('drops the source the reader is denied, and carries neither its id nor its title', () => {
    const result = storedBacklinkPage(TARGET, WS, { db, readerId: READER })
    expect(result.total).toBe(1)
    expect(result.items).toHaveLength(1)
    expect(result.items[0]!.sourcePageId).toBe(OPEN)
    expect(result.items[0]!.sourceTitle).toBe('Open source')
    const serialized = JSON.stringify(result)
    expect(serialized).not.toContain(HIDDEN)
    expect(serialized).not.toContain('Salary review')
    expect(serialized).not.toContain('the target page')
  })

  it('gives a reader with no seat in the workspace nothing at all', () => {
    const result = storedBacklinkPage(TARGET, WS, { db, readerId: 'actor-stranger' })
    expect(result.total).toBe(0)
    expect(result.items).toEqual([])
  })
})
