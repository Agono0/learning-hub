/**
 * The admin console's schema readout: what the file has applied, what the registry still holds, and
 * that a step the file has not recorded is named as pending rather than counted as done.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-schema-status-')), 'db.db')

let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  await db.initDb({ path: process.env.LEARNING_HUB_DB })
})

describe('readSchemaStatus', () => {
  it('reports the registry version as applied on a freshly migrated file', () => {
    const status = db.readSchemaStatus()
    expect(status.version).toBe(db.LATEST_MIGRATION_ID)
    expect(status.registryVersion).toBe(db.LATEST_MIGRATION_ID)
    expect(status.pending).toEqual([])
    expect(status.applied.length).toBeGreaterThan(300)
    // Newest first: the head row is the version the file reports.
    expect(status.applied[0]!.id).toBe(status.version)
  })

  it('names a registry step the file has not recorded as pending, not as applied', () => {
    const head = db.readSchemaStatus().applied[0]!
    db.getDb().delete(db.schemaMigrations).where(eq(db.schemaMigrations.id, head.id)).run()
    const after = db.readSchemaStatus()
    expect(after.version).toBeLessThan(head.id)
    expect(after.pending.map((m) => m.id)).toEqual([head.id])
    expect(after.applied.some((m) => m.id === head.id)).toBe(false)
  })
})
