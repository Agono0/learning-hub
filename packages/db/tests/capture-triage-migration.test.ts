/**
 * Migration 057 (capture triage): additive columns on `quick_captures`, backfill of already processed
 * rows, idempotency. Direct migration tests on a hand-built pre-057 table, so they do not depend on
 * what number the migration lands under.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { runMigrations } from '../src/migrations/runner'
import { captureTriageMigration } from '../src/migrations/057-capture-triage'
import type { RawSqliteHandle } from '../src/index'

const open = () => {
  const raw = new Database(':memory:') as unknown as RawSqliteHandle
  raw.exec(`CREATE TABLE quick_captures (
    id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, source_url TEXT, source_title TEXT,
    tags TEXT, processed INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
  );`)
  const ins = raw.prepare(
    'INSERT INTO quick_captures (text, processed, created_at) VALUES (?, ?, ?)',
  )
  ins.run('a', 0, '2026-01-01T00:00:00.000Z')
  ins.run('b', 1, '2026-01-02T00:00:00.000Z')
  ins.run('c', 0, '2026-01-03T00:00:00.000Z')
  return raw
}

const rows = (raw: RawSqliteHandle) =>
  raw
    .prepare('SELECT text, processed, triage_state, accepted_ref FROM quick_captures ORDER BY id')
    .all() as {
    text: string
    processed: number
    triage_state: number
    accepted_ref: string | null
  }[]

describe('057 capture-triage', () => {
  it('adds the five columns and maps processed rows to accepted with no destination', () => {
    const raw = open()
    const report = runMigrations(raw, [captureTriageMigration])
    expect(report.applied.map((m) => m.id)).toEqual([57])
    const cols = (raw.pragma('table_info("quick_captures")') as { name: string }[]).map(
      (c) => c.name,
    )
    expect(cols).toEqual(
      expect.arrayContaining([
        'triage_state',
        'deferred_until',
        'accepted_at',
        'accepted_ref',
        'discarded_at',
      ]),
    )
    expect(rows(raw)).toEqual([
      { text: 'a', processed: 0, triage_state: 0, accepted_ref: null },
      { text: 'b', processed: 1, triage_state: 1, accepted_ref: null },
      { text: 'c', processed: 0, triage_state: 0, accepted_ref: null },
    ])
  })

  it('keeps every new column nullable so an older device row can be merged', () => {
    const raw = open()
    runMigrations(raw, [captureTriageMigration])
    const info = raw.pragma('table_info("quick_captures")') as {
      name: string
      notnull: number
      dflt_value: string | null
    }[]
    for (const name of [
      'triage_state',
      'deferred_until',
      'accepted_at',
      'accepted_ref',
      'discarded_at',
    ]) {
      expect(info.find((c) => c.name === name)?.notnull).toBe(0)
    }
    expect(info.find((c) => c.name === 'triage_state')?.dflt_value).toBe('0')
  })

  it('is idempotent: a second run changes nothing, even after rows were triaged', () => {
    const raw = open()
    runMigrations(raw, [captureTriageMigration])
    raw.exec("UPDATE quick_captures SET triage_state = 3, processed = 1 WHERE text = 'c';")
    const before = rows(raw)
    captureTriageMigration.up({
      raw,
      hasTable: () => true,
      hasColumn: (t: string, c: string) =>
        (raw.pragma(`table_info("${t}")`) as { name: string }[]).some((x) => x.name === c),
      addColumn: () => false,
      createIndex: () => undefined,
    } as never)
    expect(rows(raw)).toEqual(before)
    expect(runMigrations(raw, [captureTriageMigration]).applied).toEqual([])
  })
})
