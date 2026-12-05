/**
 * How a link resolved, stored beside what it resolved to (spec 05 KNW-247): the resolution kind and
 * the typed target survive a round trip, a row written before these columns keeps nulls, and the
 * migration that adds them is idempotent.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { linkIndexMigration } from '../src/migrations/074-link-index'
import { indexResolutionMigration } from '../src/migrations/158-index-resolution'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

async function setup() {
  const { initDb } = await import('../src/index')
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'linkidx-')), 'db.sqlite') })
  const workspace = createPageWorkspace('Index', db)
  return { db, workspaceId: workspace.id }
}

const row = (over: Record<string, unknown> = {}) => ({
  id: 'row-1',
  targetKind: 'page' as const,
  targetId: 'page-9',
  linkType: 'link' as const,
  context: 'see this',
  displayText: 'the budget',
  line: 3,
  contentHash: 'hash',
  ...over,
})

describe('resolution columns', () => {
  it('round trips the resolution kind and the typed target', async () => {
    const { workspaceId } = await setup()
    const { replacePageLinkRows, listPageLinkRows } = await import('../src/repos/link-index')
    replacePageLinkRows({
      workspaceId,
      pageId: 'page-1',
      rows: [row({ resolvedKind: 'alias', typedTarget: 'Budget 2026' })],
    })
    const [stored] = listPageLinkRows({ workspaceId, pageId: 'page-1' })
    expect(stored.resolvedKind).toBe('alias')
    expect(stored.typedTarget).toBe('Budget 2026')
  })

  it('keeps a row written without them readable, with nulls', async () => {
    const { workspaceId } = await setup()
    const { replacePageLinkRows, listBacklinkRows } = await import('../src/repos/link-index')
    replacePageLinkRows({ workspaceId, pageId: 'page-1', rows: [row()] })
    const [stored] = listBacklinkRows({ workspaceId, targetId: 'page-9' })
    expect(stored.resolvedKind).toBeNull()
    expect(stored.typedTarget).toBeNull()
  })
})

describe('backlinks by kind', () => {
  it('keeps a card id and a page id with the same text apart when a kind is given', async () => {
    const { workspaceId } = await setup()
    const { replacePageLinkRows, listBacklinkRows } = await import('../src/repos/link-index')
    replacePageLinkRows({
      workspaceId,
      pageId: 'page-1',
      rows: [
        row({ id: 'r-card', targetKind: 'card', targetId: '12', resolvedKind: 'card-id' }),
        row({ id: 'r-page', targetKind: 'page', targetId: '12' }),
      ],
    })
    expect(listBacklinkRows({ workspaceId, targetId: '12' })).toHaveLength(2)
    const cards = listBacklinkRows({ workspaceId, targetId: '12', kind: 'card' })
    expect(cards.map((r) => r.id)).toEqual(['r-card'])
  })
})

describe('migration 158', () => {
  it('adds both columns once and is idempotent', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    linkIndexMigration.up(ctx)
    indexResolutionMigration.up(ctx)
    indexResolutionMigration.up(ctx)
    const cols = (
      raw.prepare('PRAGMA table_info("link_index_rows")').all() as { name: string }[]
    ).map((c) => c.name)
    expect(cols).toContain('resolved_kind')
    expect(cols).toContain('typed_target')
  })
})
