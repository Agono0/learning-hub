/** CAP-27: a private-window capture is absent from backupAll unless asked for. */
import { beforeAll, describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { initDb, type RawSqliteHandle } from '../src/index'
import { backupAll } from '../src/backup'

let ddlSource: RawSqliteHandle
beforeAll(async () => {
  ddlSource = (await initDb({ path: ':memory:' })).$client
})

function seeded(): Database.Database {
  const sqlite = new Database(':memory:')
  const ddls = ddlSource
    .prepare(
      "SELECT sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'fts_%' AND sql IS NOT NULL",
    )
    .all() as { sql: string }[]
  for (const { sql } of ddls) sqlite.exec(sql)
  const ins = sqlite.prepare(
    'INSERT INTO quick_captures (text, private_context, created_at) VALUES (?, ?, ?)',
  )
  ins.run('normal clip', 0, '2026-12-04T10:00:00Z')
  ins.run('private clip', 1, '2026-12-04T10:01:00Z')
  return sqlite
}

const texts = (b: ReturnType<typeof backupAll>) =>
  (b.tables['quick_captures'] ?? []).map((r) => String(r['text']))

describe('backupAll and private captures', () => {
  it('leaves a private capture out by default', () => {
    expect(texts(backupAll(seeded() as unknown as RawSqliteHandle))).toEqual(['normal clip'])
  })
  it('keeps it when the same-device safety copy asks', () => {
    const b = backupAll(seeded() as unknown as RawSqliteHandle, { includePrivate: true })
    expect(texts(b).sort()).toEqual(['normal clip', 'private clip'])
  })
})
