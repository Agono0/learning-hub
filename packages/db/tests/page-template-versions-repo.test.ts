/**
 * Migration 283 and template versions (spec 04 PGS-264). Registered in migrations/index.ts, so a
 * fresh database already has the table; the migration is run again here to prove it is idempotent.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMigrationContext, MIGRATIONS } from '../src/migrations'
import { pageTemplateVersionsMigration } from '../src/migrations/283-page-template-versions'
import {
  TEMPLATE_VERSION_RETENTION_MS,
  deletePageTemplate,
  getPageTemplate,
  getRawDb,
  initDb,
  listPageTemplateVersions,
  restorePageTemplateVersion,
  savePageTemplate,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const WS = 'W'.repeat(26)
const T0 = Date.UTC(2026, 11, 1)
const save = (body: string, now: number, title = 'Weekly') =>
  savePageTemplate({ id: 'tpl-1', workspaceId: WS, title, body }, { db, now })

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'ptv-')), 'db.sqlite') })
  setDb(db)
  pageTemplateVersionsMigration.up(createMigrationContext(getRawDb()))
  pageTemplateVersionsMigration.up(createMigrationContext(getRawDb()))
})

describe('migration 283', () => {
  it('creates the table and index, idempotently, and is registered in order', () => {
    const names = getRawDb()
      .prepare("SELECT name FROM sqlite_master WHERE name LIKE 'page_template_versions%'")
      .all()
    expect(names).toHaveLength(2)
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids).toEqual([...ids].sort((a, b) => a - b))
    expect(ids).toContain(283)
  })
})

describe('template versions', () => {
  it('bumps the version by one and keeps the replaced body', () => {
    expect(save('one', T0).version).toBe(1)
    expect(save('two', T0 + 1000).version).toBe(2)
    expect(save('three', T0 + 2000).version).toBe(3)
    const versions = listPageTemplateVersions('tpl-1', WS, { db, now: T0 + 3000 })
    expect(versions.map((v) => [v.version, v.body])).toEqual([
      [2, 'two'],
      [1, 'one'],
    ])
    expect(getPageTemplate('tpl-1', WS, { db })!.body).toBe('three')
  })

  it('keeps no version row for the first save', () => {
    save('one', T0)
    expect(listPageTemplateVersions('tpl-1', WS, { db, now: T0 })).toEqual([])
  })

  it('restores an earlier body as a new version and keeps the body it replaced', () => {
    save('one', T0)
    save('two', T0 + 1000)
    const restored = restorePageTemplateVersion('tpl-1', WS, 1, { db, now: T0 + 2000 })!
    expect(restored.version).toBe(3)
    expect(restored.body).toBe('one')
    const bodies = listPageTemplateVersions('tpl-1', WS, { db, now: T0 + 3000 }).map((v) => v.body)
    expect(bodies).toEqual(['two', 'one'])
  })

  it('returns null for a version that does not exist', () => {
    save('one', T0)
    expect(restorePageTemplateVersion('tpl-1', WS, 9, { db, now: T0 })).toBeNull()
    expect(restorePageTemplateVersion('nope', WS, 1, { db, now: T0 })).toBeNull()
  })

  it('hides and prunes versions older than 30 days', () => {
    save('one', T0)
    save('two', T0 + 1000)
    const later = T0 + TEMPLATE_VERSION_RETENTION_MS + 5000
    expect(listPageTemplateVersions('tpl-1', WS, { db, now: later })).toEqual([])
    save('three', later)
    const rows = getRawDb()
      .prepare('SELECT version FROM page_template_versions WHERE template_id = ?')
      .all('tpl-1') as { version: number }[]
    // Version 1 was replaced at T0 + 1000 and aged out; the body this save replaced (version 2)
    // is stamped now and kept.
    expect(rows.map((r) => r.version)).toEqual([2])
  })

  it('does not leak versions across workspaces', () => {
    save('one', T0)
    save('two', T0 + 1000)
    expect(listPageTemplateVersions('tpl-1', 'X'.repeat(26), { db, now: T0 + 2000 })).toEqual([])
  })

  it('deleting a template removes its versions', () => {
    save('one', T0)
    save('two', T0 + 1000)
    expect(deletePageTemplate('tpl-1', WS, { db })).toBe(true)
    expect(listPageTemplateVersions('tpl-1', WS, { db, now: T0 + 2000 })).toEqual([])
  })
})
