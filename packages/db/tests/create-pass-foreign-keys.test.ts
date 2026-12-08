/**
 * The create pass and `PRAGMA foreign_keys`.
 *
 * `ensureSchema` runs the whole pass - tables, the migration registry, indexes - inside one
 * transaction, and SQLite ignores `PRAGMA foreign_keys` inside a transaction. So a step that rebuilds
 * a parent table (816 for `sources`, 817 for the exam tables) dropped that parent with foreign keys
 * still on, and SQLite's implicit `DELETE FROM` before the drop cascaded into every child row:
 * highlights, reading_books, reading_book_chapters, reading_book_pages, reading_positions and
 * sq3r_sessions. 816 refuses to run in that state, and that refusal - not the runner's call order -
 * was the only thing standing between the pass and silent data loss. It is also why a fresh database
 * could not boot: every database-booting test died on this guard.
 *
 * So the pragma is set outside the transaction, before it opens, and only when a pending step says
 * it needs that (`foreignKeysOff`). These two cases pin both halves: the pass runs, and it hands the
 * connection back with foreign key checks on.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { initDb } from '../src/client'
import '../src/migrations'

const freshPath = () => join(mkdtempSync(join(tmpdir(), 'lh-create-pass-')), 'db.db')

describe('the create pass and foreign key checks', () => {
  it('boots a database whose pending steps rebuild a parent table', async () => {
    // Without the pragma outside the transaction this throws from 816's own guard, which is why the
    // app could not open a fresh database at all.
    const db = await initDb({ path: freshPath() })
    const applied = (
      db.$client.prepare('SELECT id FROM schema_migrations WHERE id IN (816, 817)').all() as {
        id: number
      }[]
    ).map((r) => r.id)
    expect(applied.sort()).toEqual([816, 817])
  })

  it('leaves foreign key checks on, and nothing broken, when the pass ends', async () => {
    const db = await initDb({ path: freshPath() })
    const raw = db.$client
    expect((raw.pragma('foreign_keys') as { foreign_keys: number }[])[0].foreign_keys).toBe(1)
    expect(raw.pragma('foreign_key_check')).toEqual([])
    // The rebuild kept the wiring: the children still reference the rebuilt parent.
    const fks = raw.pragma('foreign_key_list("highlights")') as { table: string }[]
    expect(fks.some((fk) => fk.table === 'sources')).toBe(true)
  })
})
