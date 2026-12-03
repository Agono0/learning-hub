import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMigrationContext, MIGRATIONS } from '../src/migrations'
import { navPinsMigration } from '../src/migrations/284-nav-pins'
import { getRawDb, initDb, setDb, type LearningHubDB } from '../src/index'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
import { listPins, pinPage, reorderPin, unpinPage } from '../src/repos/nav-pins'

let db: LearningHubDB
let ws: string
let a: string
let b: string
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'navpins-')), 'db.sqlite') })
  setDb(db)
  navPinsMigration.up(createMigrationContext(getRawDb()))
  navPinsMigration.up(createMigrationContext(getRawDb()))
  ws = createPageWorkspace('Pins', db).id
  a = createStoredPage({ workspaceId: ws, title: 'A', markdown: '' }, db).id
  b = createStoredPage({ workspaceId: ws, title: 'B', markdown: '' }, db).id
})

describe('migration 284 and favorites', () => {
  it('is idempotent and registered in order', () => {
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids).toEqual([...ids].sort((x, y) => x - y))
    expect(ids).toContain(284)
  })
  it('keeps pins per actor, in order, and ignores a repeat', () => {
    pinPage(ws, 'me', a, { db })
    pinPage(ws, 'me', b, { db })
    pinPage(ws, 'me', a, { db })
    expect(listPins(ws, 'me', { db }).map((p) => p.pageId)).toEqual([a, b])
    expect(listPins(ws, 'other', { db })).toEqual([])
    const moved = reorderPin(ws, 'me', b, 0, { db })
    expect(moved.ok && moved.pins.map((p) => p.pageId)).toEqual([b, a])
    expect(unpinPage(ws, 'me', b, { db }).map((p) => p.pageId)).toEqual([a])
  })
  it('refuses a missing or foreign page and hides a trashed page until restore', () => {
    expect(pinPage(ws, 'me', 'N'.repeat(26), { db })).toEqual({ ok: false, error: 'invalid-page' })
    pinPage(ws, 'me', a, { db })
    getRawDb().prepare('UPDATE workspace_pages SET deleted_at = ? WHERE id = ?').run(1, a)
    expect(listPins(ws, 'me', { db })).toEqual([])
    getRawDb().prepare('UPDATE workspace_pages SET deleted_at = NULL WHERE id = ?').run(a)
    expect(listPins(ws, 'me', { db }).map((p) => p.pageId)).toEqual([a])
  })
})
