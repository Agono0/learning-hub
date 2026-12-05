/**
 * The capture address preflight: it names offending rows by id and label, never prints a local part,
 * writes nothing, and passes a database whose rows are all in the issued format.
 */
import { afterEach, describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preflight } from '../../../scripts/check-capture-address-format'

const GOOD = 'k7f3nq2xr4tb6mza5dcy7hwe'
const SHORT = 'k7f3nq2xr4tb'
const WRONG_ALPHABET = 'K7F3NQ2XR4TB6MZA5DCY7HWE'

let dir = ''
afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true })
  dir = ''
})

function makeDb(rows: [string, string, string, string | null][]): string {
  dir = mkdtempSync(join(tmpdir(), 'lh-addr-preflight-'))
  const path = join(dir, 'test.db')
  const db = new Database(path)
  db.exec(
    'CREATE TABLE capture_mail_addresses (id TEXT PRIMARY KEY NOT NULL, local_part TEXT NOT NULL, label TEXT NOT NULL, created_at TEXT NOT NULL, revoked_at TEXT)',
  )
  const insert = db.prepare('INSERT INTO capture_mail_addresses VALUES (?, ?, ?, ?, ?)')
  for (const [id, localPart, label, revokedAt] of rows)
    insert.run(id, localPart, label, '2026-12-06T00:00:00Z', revokedAt)
  db.close()
  return path
}

describe('preflight', () => {
  it('passes when every unrevoked row is in the issued format', () => {
    const result = preflight(makeDb([['a1', GOOD, 'Main', null]]))
    expect(result.code).toBe(0)
  })

  it('exits 1 naming ids and labels and never a local part', () => {
    const path = makeDb([
      ['a1', GOOD, 'Main', null],
      ['a2', SHORT, 'Imported', null],
      ['a3', WRONG_ALPHABET, 'Hand insert', null],
    ])
    const result = preflight(path)
    const text = result.lines.join('\n')
    expect(result.code).toBe(1)
    expect(text).toContain('a2')
    expect(text).toContain('Imported')
    expect(text).toContain('a3')
    expect(text).toContain('Hand insert')
    expect(text).not.toContain('a1 ')
    for (const secret of [GOOD, SHORT, WRONG_ALPHABET])
      expect(text.toLowerCase()).not.toContain(secret.toLowerCase())
  })

  it('withholds a label that has the issued format', () => {
    const result = preflight(makeDb([['a2', SHORT, GOOD, null]]))
    expect(result.code).toBe(1)
    expect(result.lines.join('\n')).not.toContain(GOOD)
  })

  it('skips revoked rows', () => {
    expect(preflight(makeDb([['a2', SHORT, 'Old', '2026-12-01T00:00:00Z']])).code).toBe(0)
  })

  it('passes when the table does not exist yet, and exits 2 for a missing file', () => {
    dir = mkdtempSync(join(tmpdir(), 'lh-addr-preflight-'))
    const path = join(dir, 'empty.db')
    new Database(path).close()
    expect(preflight(path).code).toBe(0)
    expect(preflight(join(dir, 'missing.db')).code).toBe(2)
  })

  it('writes nothing', () => {
    const path = makeDb([['a2', SHORT, 'Imported', null]])
    const before = readFileSync(path)
    preflight(path)
    expect(readFileSync(path).equals(before)).toBe(true)
  })
})
