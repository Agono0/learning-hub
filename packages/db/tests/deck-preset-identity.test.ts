/**
 * Deck presets carry an identity a sync recognises (migration 533).
 *
 * The bug this guards: migration 456 seeds a "Default" preset on every install with its own
 * timestamp, and nothing gave that row an identity the other device could match, so every merge
 * inserted another copy - one duplicate preset per sync, in a list the learner sees.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { applyRemoteChangeSet } from '@learning-hub/core'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import * as schema from '../src/schema'
import { backupAll } from '../src/backup'
import { setDb, type RawSqliteHandle } from '../src/index'
import { createMergeBackupExecutor } from '../src/local-sync-merge'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { createMigrationContext } from '../src/migrations/runner'
import { deckPresetIdentityMigration } from '../src/migrations/533-deck-preset-identity'
import { deckPresetsMigration } from '../src/migrations/456-deck-presets'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'

function device() {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  return { sqlite, raw, db: drizzle(sqlite, { schema }) }
}

const presetRows = (d: ReturnType<typeof device>) =>
  d.sqlite
    .prepare(`SELECT id, preset_key, name, is_default FROM deck_presets ORDER BY id`)
    .all() as {
    id: number
    preset_key: string | null
    name: string
    is_default: number
  }[]

describe('migration 533, preset identity', () => {
  it('gives the seeded default a sentinel key and named presets a name key', () => {
    const sqlite = new Database(':memory:')
    const ctx = createMigrationContext(sqlite as unknown as RawSqliteHandle)
    deckPresetsMigration.up(ctx)
    deckPresetIdentityMigration.up(ctx)

    const rows = sqlite.prepare(`SELECT preset_key, name, is_default FROM deck_presets`).all() as {
      preset_key: string
      name: string
      is_default: number
    }[]
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ preset_key: 'default', name: 'Default', is_default: 1 })
  })

  it('collapses duplicates and re-points a deck that referenced a removed row', () => {
    const sqlite = new Database(':memory:')
    const ctx = createMigrationContext(sqlite as unknown as RawSqliteHandle)
    deckPresetsMigration.up(ctx)
    // The real decks table is not needed for this rule, only the column the pointer lives in.
    sqlite.exec(
      `CREATE TABLE decks (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, preset_id INTEGER)`,
    )
    // Two copies of one named preset, as an earlier merge left them, plus a deck on the later copy.
    sqlite
      .prepare(
        `INSERT INTO deck_presets (name, is_default, created_at, updated_at) VALUES ('Study', 0, '2026-01-01', '2026-01-01')`,
      )
      .run()
    sqlite
      .prepare(
        `INSERT INTO deck_presets (name, is_default, created_at, updated_at) VALUES ('Study', 0, '2026-02-02', '2026-02-02')`,
      )
      .run()
    const keeper = (
      sqlite.prepare(`SELECT MIN(id) AS id FROM deck_presets WHERE name = 'Study'`).get() as {
        id: number
      }
    ).id
    const later = (
      sqlite.prepare(`SELECT MAX(id) AS id FROM deck_presets WHERE name = 'Study'`).get() as {
        id: number
      }
    ).id
    sqlite.prepare(`INSERT INTO decks (name, preset_id) VALUES ('Arabic verbs', ?)`).run(later)

    deckPresetIdentityMigration.up(ctx)

    const study = sqlite
      .prepare(`SELECT id, preset_key FROM deck_presets WHERE name = 'Study'`)
      .all() as {
      id: number
      preset_key: string
    }[]
    expect(study).toEqual([{ id: keeper, preset_key: 'name:study' }])
    const deck = sqlite
      .prepare(`SELECT preset_id FROM decks WHERE name = 'Arabic verbs'`)
      .get() as {
      preset_id: number
    }
    expect(deck.preset_id).toBe(keeper)

    // Running it again changes nothing and does not throw on the unique index.
    deckPresetIdentityMigration.up(ctx)
    expect(
      presetRows({ sqlite, raw: sqlite as unknown as RawSqliteHandle, db: null as never }),
    ).toHaveLength(2)
  })
})

describe('merging presets between two devices', () => {
  it('does not add a preset on a second merge of the same payload', async () => {
    const a = device()
    const b = device()
    setDb(a.db)
    const payload = backupAll(a.raw)
    const executor = createMergeBackupExecutor(b.raw)

    const before = presetRows(b).length
    expect(presetRows(a)).toHaveLength(1)

    const first = await applyRemoteChangeSet(executor, payload)
    expect(first.ok).toBe(true)
    const afterFirst = presetRows(b).length

    const second = await applyRemoteChangeSet(executor, payload)
    expect(second.ok).toBe(true)
    // The regression: every merge of the same payload used to insert another "Default".
    expect(presetRows(b).length).toBe(afterFirst)
    expect(afterFirst).toBe(before)
    expect(presetRows(b).every((row) => row.preset_key === 'default')).toBe(true)
  })

  it('keeps a deck pointed at the preset it followed, and resolves it on the other device', async () => {
    const a = device()
    const b = device()
    setDb(a.db)
    const seeded = presetRows(a)[0]!
    a.sqlite
      .prepare(
        `INSERT INTO decks (name, preset_id, created_at)
         VALUES ('Arabic verbs', ?, '2026-12-03T00:00:00.000Z')`,
      )
      .run(seeded.id)

    const result = await applyRemoteChangeSet(createMergeBackupExecutor(b.raw), backupAll(a.raw))
    expect(result.ok).toBe(true)

    const deck = b.sqlite
      .prepare(`SELECT id, preset_id FROM decks WHERE name = 'Arabic verbs'`)
      .get() as {
      id: number
      preset_id: number
    }
    expect(deck).toBeDefined()
    const preset = b.sqlite
      .prepare(`SELECT preset_key, name FROM deck_presets WHERE id = ?`)
      .get(deck.preset_id) as { preset_key: string; name: string }
    expect(preset).toEqual({ preset_key: 'default', name: 'Default' })
  })
})
