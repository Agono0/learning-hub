/**
 * Migration 747: one guild per person is kept by the database. With duplicate aliases already in
 * the table it refuses to run and names them, without deleting, merging or renaming a row, because
 * which member keeps the alias is a human's decision (issue #3954).
 */
import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { guildMembersUniqueAliasMigration } from '../src/migrations/747-guild-members-unique-alias'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const SCHEMA = `
  CREATE TABLE guilds (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    total_xp INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE guild_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id INTEGER NOT NULL REFERENCES guilds(id) ON DELETE CASCADE,
    alias TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    xp_contributed INTEGER NOT NULL DEFAULT 0,
    joined_at TEXT NOT NULL
  );
  CREATE INDEX guild_members_guild_idx ON guild_members (guild_id);
  CREATE INDEX guild_members_alias_idx ON guild_members (alias);
  INSERT INTO guilds (id, name, total_xp) VALUES (1, 'Alpha', 100), (2, 'Guild B', 50);
`

/** ann is in two guilds, and in guild 1 she is the leader. */
function withDuplicates() {
  const raw = new Database(':memory:')
  raw.pragma('foreign_keys = ON')
  raw.exec(`${SCHEMA}
    INSERT INTO guild_members (id, guild_id, alias, role, xp_contributed, joined_at) VALUES
      (1, 1, 'ann',   'leader', 10, '2026-01-01T00:00:00Z'),
      (2, 2, 'ann',   'member',  5, '2026-01-02T00:00:00Z'),
      (3, 2, 'bob',   'member',  7, '2026-01-03T00:00:00Z'),
      (4, 1, 'carol', 'member',  3, '2026-01-04T00:00:00Z');
  `)
  return raw
}

/** The same table with no duplicate alias. */
function withoutDuplicates() {
  const raw = new Database(':memory:')
  raw.pragma('foreign_keys = ON')
  raw.exec(`${SCHEMA}
    INSERT INTO guild_members (id, guild_id, alias, role, xp_contributed, joined_at) VALUES
      (1, 1, 'ann',   'leader', 10, '2026-01-01T00:00:00Z'),
      (2, 2, 'bob',   'leader',  7, '2026-01-03T00:00:00Z'),
      (3, 1, 'carol', 'member',  3, '2026-01-04T00:00:00Z');
  `)
  return raw
}

const run = (raw: Database.Database) =>
  guildMembersUniqueAliasMigration.up(createMigrationContext(raw as unknown as RawSqliteHandle))

const members = (raw: Database.Database) =>
  raw
    .prepare('SELECT id, guild_id, alias, role, xp_contributed FROM guild_members ORDER BY id')
    .all()

const indexNames = (raw: Database.Database) =>
  (
    raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'guild_members'`)
      .all() as { name: string }[]
  ).map((r) => r.name)

it('refuses to run while two rows share an alias, and names the alias and its rows', () => {
  const raw = withDuplicates()
  expect(() => run(raw)).toThrow(/"ann" on rows 1, 2/)
  expect(() => run(raw)).toThrow(/more than one row for 1 alias/)
})

it('deletes nothing, renames nothing and merges no XP when it refuses', () => {
  const raw = withDuplicates()
  const before = members(raw)
  expect(() => run(raw)).toThrow()
  expect(members(raw)).toEqual(before)
  // No leader was promoted and no index was swapped while the data was still wrong.
  expect(indexNames(raw)).toContain('guild_members_alias_idx')
  expect(indexNames(raw)).not.toContain('guild_members_alias_unique')
  expect(raw.prepare('SELECT id, total_xp FROM guilds ORDER BY id').all()).toEqual([
    { id: 1, total_xp: 100 },
    { id: 2, total_xp: 50 },
  ])
})

it('names every duplicate, not just the first', () => {
  const raw = withDuplicates()
  raw
    .prepare(
      `INSERT INTO guild_members (id, guild_id, alias, role, xp_contributed, joined_at) VALUES (5, 1, 'ann', 'member', 1, '2026-01-05T00:00:00Z')`,
    )
    .run()
  raw
    .prepare(
      `INSERT INTO guild_members (id, guild_id, alias, role, xp_contributed, joined_at) VALUES (6, 2, 'bob', 'member', 2, '2026-01-06T00:00:00Z')`,
    )
    .run()
  let message = ''
  try {
    run(raw)
  } catch (err) {
    message = (err as Error).message
  }
  expect(message).toContain('more than one row for 2 alias')
  expect(message).toContain('"ann" on rows 1, 2, 5')
  expect(message).toContain('"bob" on rows 3, 6')
})

it('makes the alias unique once there are no duplicates, and drops the plain index', () => {
  const raw = withoutDuplicates()
  const before = members(raw)
  run(raw)
  expect(members(raw)).toEqual(before)
  expect(indexNames(raw)).toContain('guild_members_alias_unique')
  expect(indexNames(raw)).not.toContain('guild_members_alias_idx')
  const insert = raw.prepare(
    `INSERT INTO guild_members (guild_id, alias, role, xp_contributed, joined_at) VALUES (?, ?, 'member', 0, '2026-02-01T00:00:00Z')`,
  )
  expect(() => insert.run(1, 'ann')).toThrow(/UNIQUE/)
  expect(() => insert.run(1, 'dave')).not.toThrow()
})

it('is idempotent on a table with no duplicates, and leaves a database with no guild_members table alone', () => {
  const raw = withoutDuplicates()
  run(raw)
  expect(() => run(raw)).not.toThrow()
  expect(indexNames(raw)).toContain('guild_members_alias_unique')

  const empty = new Database(':memory:')
  expect(() =>
    guildMembersUniqueAliasMigration.up(
      createMigrationContext(empty as unknown as RawSqliteHandle),
    ),
  ).not.toThrow()
})

it('is registered once, in order, as migration 747', () => {
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  expect(MIGRATIONS.filter((m) => m.id === 747)).toHaveLength(1)
  expect(MIGRATIONS.filter((m) => m.name === 'guild-members-unique-alias')).toHaveLength(1)
})
