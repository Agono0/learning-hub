import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import type { RawSqliteHandle } from '../src/index'
import { backupAll } from '../src/backup'
import { mergeBackup } from '../src/sync'

function createDb() {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  return { sqlite, raw }
}
function put(db: Database.Database, table: string, vals: Record<string, unknown>) {
  const cols = db.prepare(`PRAGMA table_info("${table}")`).all() as any[]
  const row: Record<string, unknown> = { ...vals }
  for (const c of cols) {
    if (c.name in row || !c.notnull || c.dflt_value !== null) continue
    row[c.name] = /json|tags|payload|meta/i.test(c.name)
      ? '[]'
      : /INT|REAL|NUM/i.test(c.type)
        ? 0
        : /^\s*$/.test(c.type)
          ? ''
          : 'x'
  }
  const names = Object.keys(row)
  try {
    db.prepare(
      `INSERT INTO "${table}" (${names.map((n) => `"${n}"`).join(',')}) VALUES (${names.map(() => '?').join(',')})`,
    ).run(...Object.values(row))
  } catch (e) {
    throw new Error(table + ' ' + JSON.stringify(row) + ' ' + e)
  }
}
const day = (n: number) => new Date(Date.UTC(2026, 11, n)).toISOString()

function seed(db: Database.Database, reviews: number[]) {
  put(db, 'decks', { id: 1, name: 'D' })
  put(db, 'cards', {
    id: 1,
    deck_id: 1,
    state: 0,
    reps: 0,
    type: 'basic',
    content: '{}',
    due: '2026-12-01T00:00:00.000Z',
    created_at: '2026-12-01T00:00:00.000Z',
  })
  for (const d of reviews)
    put(db, 'revlog', {
      id: Date.UTC(2026, 11, d),
      card_id: 1,
      rating: 3,
      reviewed_at: day(d),
      elapsed_days: 0,
    })
}

describe('probe: mergeBackup FSRS replay vs a review that lands while it awaits', () => {
  it('replays from the history that includes a review written between the merge commit and the replay commit', async () => {
    const remote = createDb()
    seed(remote.sqlite, [1, 2, 3])
    const snapshot = backupAll(remote.sqlite)

    const local = createDb()
    seed(local.sqlite, [1])
    const p = mergeBackup(snapshot, local.raw) // step 1 commits synchronously, then awaits replay
    // the person grades the card right now, on the same database
    put(local.sqlite, 'revlog', {
      id: Date.UTC(2026, 11, 7),
      card_id: 1,
      rating: 3,
      reviewed_at: day(7),
      elapsed_days: 0,
    })
    local.sqlite
      .prepare('UPDATE cards SET reps = 4, due = ?, last_review = ? WHERE id = 1')
      .run('2027-01-20T00:00:00.000Z', day(7))
    await p
    const card = local.sqlite
      .prepare('SELECT reps, due, last_review FROM cards WHERE id = 1')
      .get() as any
    // The review is in the log, so the schedule must include it: four reviews, the last on 12-07,
    // and a due date after that review rather than the 12-15 an older history produced.
    expect(card.reps).toBe(4)
    expect(card.last_review).toBe(day(7))
    expect(card.due > day(7)).toBe(true)
  })
})
