import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { guildInvitesMigration } from '../src/migrations/113-guild-invites'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

function fresh() {
  const raw = new Database(':memory:')
  raw.pragma('foreign_keys = ON')
  raw.exec(
    `CREATE TABLE guilds (id INTEGER PRIMARY KEY, name TEXT); INSERT INTO guilds VALUES (1, 'G');`,
  )
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  guildInvitesMigration.up(ctx)
  guildInvitesMigration.up(ctx)
  return raw
}

it('adds the tables and the two guild settings idempotently, with old guilds unchanged', () => {
  const raw = fresh()
  const cols = (raw.pragma('table_info(guilds)') as { name: string }[]).map((c) => c.name)
  expect(cols).toEqual(['id', 'name', 'member_limit', 'join_approval'])
  expect(raw.prepare('SELECT member_limit, join_approval FROM guilds').get()).toEqual({
    member_limit: null,
    join_approval: 0,
  })
})

it('refuses a use limit above 20 and a duplicate digest, and cascades with the guild', () => {
  const raw = fresh()
  const ins = raw.prepare(
    `INSERT INTO guild_invites (id, guild_id, code_digest, role, max_uses, expires_at, created_by, created_at) VALUES (?, 1, ?, 'member', ?, 9, 'u', 1)`,
  )
  expect(() => ins.run('a', 'd1', 21)).toThrow()
  ins.run('a', 'd1', 20)
  expect(() => ins.run('b', 'd1', 1)).toThrow()
  raw.prepare('DELETE FROM guilds WHERE id = 1').run()
  expect(raw.prepare('SELECT count(*) AS n FROM guild_invites').get()).toEqual({ n: 0 })
})

it('is registered once, in order, as migration 113', () => {
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  expect(MIGRATIONS.filter((m) => m.id === 113)).toHaveLength(1)
})
