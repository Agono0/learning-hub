/**
 * An edit that changes a natural key must tombstone the key the row abandons (spec 26
 * LSYN-006/LSYN-020): otherwise the other devices keep the stale row and the editor keeps both.
 *
 * The list below is the gate. Every table whose natural key is built from user-editable text belongs
 * in it, with the repo call that edits that text, and every entry has to leave a tombstone for the
 * old key behind. A table that gains an editable key field and is not added here is a table whose
 * edits will not sync.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type RawSqliteHandle, type LearningHubDB } from '../src/index'
import { createQuote, updateQuote } from '../src/repos/quotes'
import { createHabit, updateHabit } from '../src/repos/habits'
import { createNote, updateNote } from '../src/repos/notes'
import {
  addRoutineStep,
  createRoutine,
  updateRoutine,
  updateRoutineStep,
} from '../src/repos/focus-extras'
import { createCanvas, updateCanvas } from '../src/repos/canvas'
import { createSource, updateSource } from '../src/repos/reading'
import { createCommitment, createIfThenPlan, updateIfThenPlan } from '../src/repos/goals'
import { createIdea, updateIdea } from '../src/repos/ideas'
import { createPalace, updatePalace } from '../src/repos/memory'
import { computeRecordNaturalKey } from '../src/sync'

function freshDb(): LearningHubDB {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return db
}

/** The key the database actually holds for a row, not the one a repo call happens to return. */
function storedKey(db: LearningHubDB, table: string, id: number): string | null {
  const row = db.$client.prepare(`SELECT * FROM "${table}" WHERE id = ?`).get(id) as
    Record<string, unknown> | undefined
  return row ? computeRecordNaturalKey(table, row) : null
}

function tombstones(db: LearningHubDB): { table_name: string; record_key: string }[] {
  return db.$client.prepare('SELECT table_name, record_key FROM "sync_tombstones"').all() as {
    table_name: string
    record_key: string
  }[]
}

/** One editable-key table: seed a row, edit the key field through its repo, return the old key. */
const EDITABLE_KEY_TABLES: {
  table: string
  edit: (db: LearningHubDB) => { oldKey: string | null }
}[] = [
  {
    table: 'quotes',
    edit: (db) => {
      const row = createQuote({ text: 'Original wording', author: 'Editor' }, { db })
      const oldKey = storedKey(db, 'quotes', row.id)
      updateQuote(row.id, { text: 'Edited wording' }, { db })
      return { oldKey }
    },
  },
  {
    table: 'notes',
    edit: (db) => {
      const row = createNote({ title: 'Original note', content: 'Body' } as never, { db })
      const oldKey = storedKey(db, 'notes', row.note.id)
      updateNote(row.note.id, { title: 'Renamed note' }, { db })
      return { oldKey }
    },
  },
  {
    table: 'routines',
    edit: (db) => {
      const row = createRoutine({ name: 'Original routine' } as never, { db })
      const oldKey = storedKey(db, 'routines', row.id)
      updateRoutine(row.id, { name: 'Renamed routine' }, { db })
      return { oldKey }
    },
  },
  {
    table: 'canvases',
    edit: (db) => {
      const row = createCanvas({ title: 'Original board' } as never, { db })
      const oldKey = storedKey(db, 'canvases', row.id)
      updateCanvas(row.id, { title: 'Renamed board' }, { db })
      return { oldKey }
    },
  },
  {
    table: 'sources',
    edit: (db) => {
      const row = createSource({ title: 'Original source', content: 'Body' }, { db })
      const oldKey = storedKey(db, 'sources', row.id)
      updateSource(row.id, { title: 'Renamed source' }, { db })
      return { oldKey }
    },
  },
  {
    table: 'ifthen_plans',
    edit: (db) => {
      const row = createIfThenPlan({ condition: 'When tired', action: 'Walk' } as never, { db })
      const oldKey = storedKey(db, 'ifthen_plans', row.id)
      updateIfThenPlan(row.id, { condition: 'When rested' }, { db })
      return { oldKey }
    },
  },
  {
    table: 'ideas',
    edit: (db) => {
      const row = createIdea({ title: 'Original idea' } as never, { db })
      const oldKey = storedKey(db, 'ideas', row.id)
      updateIdea(row.id, { title: 'Renamed idea' }, { db })
      return { oldKey }
    },
  },
  {
    table: 'routine_steps',
    edit: (db) => {
      const routine = createRoutine({ name: 'Morning' } as never, { db })
      const step = addRoutineStep(routine.id, { name: 'Stretch' } as never, { db })
      const oldKey = storedKey(db, 'routine_steps', step.id)
      updateRoutineStep(step.id, { name: 'Stretch and breathe' }, { db })
      return { oldKey }
    },
  },
  {
    table: 'palaces',
    edit: (db) => {
      const palace = createPalace({ name: 'Original palace' } as never, { db })
      const oldKey = storedKey(db, 'palaces', palace.palace.id)
      updatePalace(palace.palace.id, { name: 'Renamed palace' }, { db })
      return { oldKey }
    },
  },
  {
    table: 'habits',
    edit: (db) => {
      const row = createHabit({ name: 'Original habit' } as never, { db })
      const oldKey = storedKey(db, 'habits', row.id)
      updateHabit(row.id, { name: 'Renamed habit' }, { db })
      return { oldKey }
    },
  },
]

describe('editing a natural-key field', () => {
  for (const entry of EDITABLE_KEY_TABLES) {
    it(`tombstones the abandoned key on ${entry.table}`, () => {
      const db = freshDb()
      const { oldKey } = entry.edit(db)
      expect(oldKey).toBeTruthy()
      const keys = tombstones(db).filter((t) => t.table_name === entry.table)
      expect(keys.map((t) => t.record_key)).toContain(oldKey)
    })
  }

  it('leaves no tombstone when the edit does not touch the key', () => {
    const db = freshDb()
    const row = createQuote({ text: 'Unchanged', author: 'Editor' }, { db })
    updateQuote(row.id, { favorite: true }, { db })
    expect(tombstones(db)).toHaveLength(0)
  })
})

describe('known defects in computeRecordNaturalKey', () => {
  // commitments is keyed on `pledge`, a column the table does not have (its text column is
  // `title`), so every row's key collapses to `pledge::created:<created_at>` and two rows created
  // in the same millisecond share one. Written as it.fails: it passes while the defect exists and
  // starts failing the moment someone fixes it, which is the signal to move it into the wired list
  // above. goals has the same shape (keyed on `title`, which goals does not have) and needs the
  // same fix; it has no failing test because its created_at is set per insert, so two goals only
  // collide when their timestamps are identical, which a repo call cannot force today.
  it.fails('gives two commitments created in the same millisecond different keys', () => {
    const db = freshDb()
    const at = new Date('2026-12-01T10:00:00.000Z')
    const first = createCommitment(
      { title: 'First pledge', metric: 'reviews', threshold: 3 } as never,
      {
        db,
        now: at,
      },
    )
    const second = createCommitment(
      { title: 'Second pledge', metric: 'reviews', threshold: 3 } as never,
      {
        db,
        now: at,
      },
    )
    expect(storedKey(db, 'commitments', first.id)).not.toBe(storedKey(db, 'commitments', second.id))
  })
})
