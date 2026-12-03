import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMigrationContext, MIGRATIONS } from '../src/migrations'
import { pageTemplateApplicationsMigration } from '../src/migrations/285-page-template-applications'
import {
  getRawDb,
  getTemplateApplication,
  initDb,
  recordTemplateApplication,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'pta-')), 'db.sqlite') })
  setDb(db)
  pageTemplateApplicationsMigration.up(createMigrationContext(getRawDb()))
  pageTemplateApplicationsMigration.up(createMigrationContext(getRawDb()))
})

describe('migration 285', () => {
  it('is idempotent and registered in order', () => {
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids).toEqual([...ids].sort((a, b) => a - b))
    expect(ids).toContain(285)
  })
  it('keeps only the last application per page', () => {
    const base = { pageId: 'P'.repeat(26), workspaceId: 'W'.repeat(26), templateId: 't1' }
    recordTemplateApplication({ ...base, templateVersion: 1, mode: 'insert' }, { db, now: 10 })
    recordTemplateApplication({ ...base, templateVersion: 3, mode: 'replace' }, { db, now: 20 })
    expect(getTemplateApplication(base.pageId, { db })).toMatchObject({
      templateVersion: 3,
      mode: 'replace',
      appliedAt: 20,
    })
    expect(getTemplateApplication('X'.repeat(26), { db })).toBeNull()
  })
})
