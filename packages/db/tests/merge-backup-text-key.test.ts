/**
 * #5665: mergeBackup used INSERT OR IGNORE for every table whose key is not a single integer `id`,
 * so a newer incoming row never replaced the older local one and the merge report said nothing.
 */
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

type Col = { name: string; type: string; notnull: number; dflt_value: string | null; pk: number }
const OLD = 1_700_000_000_000
const NEW = OLD + 86_400_000
const stamp = (c: Col, ms: number) => (/INT/i.test(c.type) ? ms : new Date(ms).toISOString())

/** Insert one row with every required column filled; `label` goes in the first plain text column. */
function putRow(db: Database.Database, table: string, ms: number, label: string): string {
  const cols = db.prepare(`PRAGMA table_info("${table}")`).all() as Col[]
  const row: Record<string, unknown> = {}
  let labelCol = ''
  for (const c of cols) {
    if (c.name === 'updated_at') row[c.name] = stamp(c, ms)
    else if (c.name === 'created_at') row[c.name] = stamp(c, OLD)
    else if (c.pk > 0) row[c.name] = `${table}-key-${c.name}`
    else if (c.notnull && c.dflt_value === null) {
      if (/INT|REAL|NUM/i.test(c.type)) row[c.name] = 0
      else if (/json|payload|tags/i.test(c.name)) row[c.name] = '[]'
      else if (/^(color|display_name|name|title|label|value)$/i.test(c.name) && !labelCol) {
        labelCol = c.name
        row[c.name] = label
      } else row[c.name] = `${c.name}-x`
    }
  }
  if (!labelCol) {
    const t = cols.find(
      (c) =>
        c.pk === 0 &&
        c.notnull &&
        !/INT|REAL|NUM/i.test(c.type) &&
        !/_at$/.test(c.name) &&
        !/json|payload|tags/i.test(c.name),
    )
    if (!t) throw new Error(`${table}: no plain text column to vary`)
    labelCol = t.name
    row[labelCol] = label
  }
  const names = Object.keys(row)
  db.prepare(
    `INSERT INTO "${table}" (${names.map((n) => `"${n}"`).join(',')}) VALUES (${names.map(() => '?').join(',')})`,
  ).run(...Object.values(row))
  return labelCol
}

// text id: tags, collections, mixer_presets. composite key: home_prefs.
const TABLES = ['tags', 'collections', 'mixer_presets', 'home_prefs', 'planner_day_store']

describe('mergeBackup on tables keyed by text or composite keys', () => {
  for (const table of TABLES) {
    it(`${table}: a newer incoming row replaces the local one, an older one does not, a re-merge is a no-op`, async () => {
      const local = createDb()
      const remote = createDb()
      const labelCol = putRow(local.sqlite, table, OLD, 'old')
      putRow(remote.sqlite, table, NEW, 'new')
      const read = () =>
        (
          local.sqlite.prepare(`SELECT "${labelCol}" AS v FROM "${table}"`).all() as { v: string }[]
        ).map((r) => r.v)

      const snapshot = backupAll(remote.sqlite)
      const first = await mergeBackup(snapshot, local.raw)
      expect(read()).toEqual(['new'])
      expect(first.tables.find((t) => t.table === table)?.updated).toBe(1)

      const again = await mergeBackup(snapshot, local.raw)
      expect(read()).toEqual(['new'])
      expect(again.tables.find((t) => t.table === table)?.updated ?? 0).toBe(0)

      // an older incoming copy must lose
      const stale = createDb()
      putRow(stale.sqlite, table, OLD - 1000, 'stale')
      await mergeBackup(backupAll(stale.sqlite), local.raw)
      expect(read()).toEqual(['new'])
    })
  }
})
