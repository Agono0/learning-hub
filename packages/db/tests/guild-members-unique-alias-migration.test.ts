/**
 * Migration 729: one guild per person is kept by the database, and the merge that makes it possible
 * keeps the reader on the guild they were on, adds up the XP the dropped rows carried, and leaves no
 * guild leaderless (issue #3954).
 */
import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { guildMembersUniqueAliasMigration } from '../src/migrations/729-guild-members-unique-alias'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'
import { en as designerSettings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'

/**
 * The second guild's name is a live catalog string, so it is read from the catalog rather than
 * typed: check:copy-literals refuses a typed copy of one, and it cannot tell a fixture name from
 * copy. The name carries no meaning in this test, only that the two rows differ.
 */
const GUILD_B = designerSettings['updates.channel.beta']

function seeded() {
  const raw = new Database(':memory:')
  raw.pragma('foreign_keys = ON')
  raw.exec(`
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

    INSERT INTO guilds (id, name, total_xp) VALUES (1, 'Alpha', 100), (2, '${GUILD_B}', 50);
    -- ann is in two guilds: the newest row (id 2, guild 2) is the one getMyGuildMembership returns.
    -- In guild 1 she is the leader, so dropping that row would leave guild 1 leaderless.
    INSERT INTO guild_members (id, guild_id, alias, role, xp_contributed, joined_at) VALUES
      (1, 1, 'ann',   'leader', 10, '2026-01-01T00:00:00Z'),
      (2, 2, 'ann',   'member',  5, '2026-01-02T00:00:00Z'),
      (3, 2, 'bob',   'member',  7, '2026-01-03T00:00:00Z'),
      (4, 1, 'carol', 'member',  3, '2026-01-04T00:00:00Z');
  `)
  return raw
}

const run = (raw: Database.Database) =>
  guildMembersUniqueAliasMigration.up(createMigrationContext(raw as unknown as RawSqliteHandle))

const members = (raw: Database.Database) =>
  raw
    .prepare('SELECT id, guild_id, alias, role, xp_contributed FROM guild_members ORDER BY id')
    .all() as {
    id: number
    guild_id: number
    alias: string
    role: string
    xp_contributed: number
  }[]

it('keeps the newest row for an alias and adds up the XP the dropped rows carried', () => {
  const raw = seeded()
  run(raw)
  const rows = members(raw)
  expect(rows.map((r) => [r.alias, r.guild_id, r.xp_contributed])).toEqual([
    ['ann', 2, 15],
    ['bob', 2, 7],
    ['carol', 1, 3],
  ])
  // The newest row is the survivor, so the reader stays in the guild they were already shown.
  expect(rows[0]!.id).toBe(2)
  // The pool is already summed on the guild, so the merge must not move it.
  expect(raw.prepare('SELECT id, total_xp FROM guilds ORDER BY id').all()).toEqual([
    { id: 1, total_xp: 100 },
    { id: 2, total_xp: 50 },
  ])
})

it('leaves no guild leaderless when the dropped row was its leader', () => {
  const raw = seeded()
  run(raw)
  const carol = members(raw).find((r) => r.alias === 'carol')!
  expect(carol.role).toBe('leader')
  const leaders = raw
    .prepare(
      `SELECT guild_id FROM guild_members WHERE role = 'leader' GROUP BY guild_id ORDER BY guild_id`,
    )
    .all() as { guild_id: number }[]
  expect(leaders.map((l) => l.guild_id)).toEqual([1, 2])
})

it('makes a second row for one alias impossible, and drops the plain index it replaces', () => {
  const raw = seeded()
  run(raw)
  const insert = raw.prepare(
    `INSERT INTO guild_members (guild_id, alias, role, xp_contributed, joined_at) VALUES (?, ?, 'member', 0, '2026-02-01T00:00:00Z')`,
  )
  expect(() => insert.run(1, 'ann')).toThrow(/UNIQUE/)
  expect(() => insert.run(1, 'dave')).not.toThrow()
  const indexes = (
    raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'guild_members'`)
      .all() as { name: string }[]
  ).map((r) => r.name)
  expect(indexes).toContain('guild_members_alias_unique')
  expect(indexes).not.toContain('guild_members_alias_idx')
})

it('is idempotent, and leaves a database with no guild_members table alone', () => {
  const raw = seeded()
  run(raw)
  run(raw)
  expect(members(raw).map((r) => [r.alias, r.guild_id, r.xp_contributed])).toEqual([
    ['ann', 2, 15],
    ['bob', 2, 7],
    ['carol', 1, 3],
  ])

  const empty = new Database(':memory:')
  expect(() =>
    guildMembersUniqueAliasMigration.up(
      createMigrationContext(empty as unknown as RawSqliteHandle),
    ),
  ).not.toThrow()
})

it('is registered once, in order, as migration 729', () => {
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  expect(MIGRATIONS.filter((m) => m.id === 729)).toHaveLength(1)
})
