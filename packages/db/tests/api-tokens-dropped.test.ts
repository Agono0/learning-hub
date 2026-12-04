/**
 * S56 (migration 642): the fake `api_tokens` table is gone from fresh databases and dropped from
 * databases that had it, and `api_keys`, the real credential table, is untouched.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { initDb } from '../src/index'
import { dropApiTokensMigration } from '../src/migrations/642-drop-api-tokens'
import { createMigrationContext } from '../src/migrations/runner'

const tables = (raw: { prepare(sql: string): { all(): unknown[] } }) =>
  (
    raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]
  ).map((r) => r.name)

describe('api_tokens is dropped', () => {
  it('a fresh database has no api_tokens and keeps api_keys', async () => {
    const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-s56-')), 't.db') })
    const raw = db.$client
    const names = tables(raw)
    expect(names).not.toContain('api_tokens')
    expect(names).toContain('api_keys')
  })

  it('642 drops a legacy table with its rows and leaves api_keys alone', async () => {
    const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-s56-')), 't.db') })
    const raw = db.$client
    raw.exec('CREATE TABLE "api_tokens" ("id" TEXT PRIMARY KEY, "workspace_id" TEXT)')
    raw.exec('CREATE INDEX "api_tokens_ws_idx" ON "api_tokens" ("workspace_id")')
    raw.exec("INSERT INTO api_tokens (id, workspace_id) VALUES ('t1', 'w1')")
    const count = () => (raw.prepare('SELECT count(*) AS n FROM api_keys').get() as { n: number }).n
    const keysBefore = count()
    dropApiTokensMigration.up(createMigrationContext(raw))
    expect(tables(raw)).not.toContain('api_tokens')
    expect(count()).toBe(keysBefore)
    // idempotent
    expect(() => dropApiTokensMigration.up(createMigrationContext(raw))).not.toThrow()
  })
})
