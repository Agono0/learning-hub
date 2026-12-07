/**
 * #5659: the ON DELETE CASCADE rebuild in `ensureCascadeForeignKeys` (client.ts) drops a table and
 * renames a copy over it. `DROP TABLE` deletes the table's triggers as well as its indexes, and only
 * indexes were restored. The migration that creates the FTS triggers (003-fts-search) is already
 * recorded by then, so the runner skips it and the triggers never come back: search for new and
 * edited cards, lessons and highlights silently stops updating after an upgrade.
 *
 * The second half of the same defect is the "already done" test: it looks for `ON DELETE CASCADE` in
 * the stored DDL, and the rebuild only rewrote the explicit `ON DELETE NO ACTION` spelling. A
 * foreign key written with no ON DELETE clause at all therefore never matched the test, so the table
 * was dropped and rewritten again on every schema change.
 *
 * Both are pinned here against the production open path (`initDb`), never the developer database.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { initDb, type RawSqliteHandle } from '../src/index'

let ddlSource: RawSqliteHandle
let dir: string

beforeAll(async () => {
  ddlSource = (await initDb({ path: ':memory:' })).$client
  dir = mkdtempSync(join(tmpdir(), 'lh-cascade-'))
})

afterAll(() => {
  rmSync(dir, { recursive: true, force: true })
})

/** The production `cards` DDL, downgraded to a shape that has not been rebuilt yet. */
function legacyCardsDdl(clause: 'bare' | 'no-action'): string {
  const row = ddlSource
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'cards'")
    .get() as { sql: string }
  return clause === 'bare'
    ? row.sql.replace(/\s+ON\s+DELETE\s+cascade/gi, '')
    : row.sql.replace(/ON\s+DELETE\s+cascade/gi, 'ON DELETE NO ACTION')
}

/** The three triggers 003-fts-search creates on `cards`, copied from the migrated source database. */
function ftsCardTriggers(): string[] {
  return (
    ddlSource
      .prepare(
        "SELECT sql FROM sqlite_master WHERE type = 'trigger' AND tbl_name = 'cards' ORDER BY name",
      )
      .all() as { sql: string }[]
  ).map((r) => r.sql)
}

/**
 * A pre-upgrade database file: the cards table in its old shape, the FTS table and triggers that
 * 003 made, one row of each, and every migration already recorded — which is the state in which the
 * triggers can only survive if the rebuild restores them.
 */
function legacyDb(name: string, clause: 'bare' | 'no-action'): string {
  const path = join(dir, `${name}.db`)
  const sqlite = new Database(path)
  sqlite.pragma('journal_mode = WAL')
  // decks is the parent of the cards foreign key, so it has to exist for foreign_key_check.
  const decks = ddlSource
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'decks'")
    .get() as { sql: string }
  sqlite.exec(decks.sql)
  sqlite.exec(legacyCardsDdl(clause))
  sqlite.exec('CREATE VIRTUAL TABLE fts_cards USING fts5(ref UNINDEXED, text)')
  for (const sql of ftsCardTriggers()) sqlite.exec(sql)
  sqlite.exec("INSERT INTO decks (id, name, created_at) VALUES (1, 'Legacy', '2026-01-01')")
  sqlite.exec(
    "INSERT INTO cards (id, deck_id, type, content, due, created_at) VALUES (1, 1, 'basic', '{}', '2026-01-01', '2026-01-01')",
  )
  const ids = ddlSource.prepare('SELECT id FROM schema_migrations').all() as { id: number }[]
  sqlite.exec('CREATE TABLE schema_migrations (id INTEGER PRIMARY KEY, name TEXT, applied_at TEXT)')
  const insert = sqlite.prepare('INSERT INTO schema_migrations (id) VALUES (?)')
  for (const { id } of ids) insert.run(id)
  sqlite.close()
  return path
}

function inspect(path: string) {
  return initDb({ path }).then((db) => {
    const raw = db.$client as RawSqliteHandle
    const cards = raw
      .prepare("SELECT sql, rootpage FROM sqlite_master WHERE type = 'table' AND name = 'cards'")
      .get() as { sql: string; rootpage: number }
    const triggers = raw
      .prepare("SELECT name FROM sqlite_master WHERE type = 'trigger' AND tbl_name = 'cards'")
      .all() as { name: string }[]
    const rows = raw.prepare('SELECT count(*) AS c FROM cards').get() as { c: number }
    return { cards, triggers: triggers.map((t) => t.name).sort(), rows: rows.c }
  })
}

describe('#5659 cascade rebuild', () => {
  it('keeps the FTS triggers when it rebuilds a table whose foreign key has no ON DELETE clause', async () => {
    const { cards, triggers, rows } = await inspect(legacyDb('bare', 'bare'))
    expect(triggers).toEqual(['fts_cards_ad', 'fts_cards_ai', 'fts_cards_au'])
    expect(rows).toBe(1)
    // The rewrite has to add the clause, or the "already done" test in the next pass never matches
    // and the table is rebuilt (and its triggers dropped) on every schema change.
    expect(cards.sql.toUpperCase()).toContain('ON DELETE CASCADE')
  })

  it('keeps the FTS triggers when it rebuilds a table whose foreign key says NO ACTION', async () => {
    const { cards, triggers, rows } = await inspect(legacyDb('noaction', 'no-action'))
    expect(triggers).toEqual(['fts_cards_ad', 'fts_cards_ai', 'fts_cards_au'])
    expect(rows).toBe(1)
    expect(cards.sql.toUpperCase()).toContain('ON DELETE CASCADE')
  })

  it('leaves a table that is already rebuilt alone on the next ensure pass', async () => {
    // The guard is `sql.includes('ON DELETE CASCADE')`, so the assertion above is the condition the
    // next pass reads. Here a full pass is forced over the rebuilt file by clearing the stamp: a
    // rebuild would allocate a new root page and re-run the INSERT ... SELECT over the whole table.
    const path = legacyDb('twice', 'bare')
    const first = await inspect(path)
    ;(await initDb({ path })).$client.exec('DELETE FROM schema_ensure_stamp')
    // A second spelling of the same path is a different cache key, so this opens the file again
    // through the production pipeline instead of returning the cached instance.
    const second = await inspect(`${dir}/./twice.db`)
    expect(second.cards.rootpage).toBe(first.cards.rootpage)
    expect(second.triggers).toEqual(first.triggers)
    expect(second.rows).toBe(1)
  })
})
