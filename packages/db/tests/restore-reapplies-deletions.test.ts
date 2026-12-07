/**
 * A restore re-applies the deletions the install recorded (#3811, REL-1906 rules 3 and 4).
 *
 * A Full Replace puts back the rows a completed deletion removed, because a backup taken before the
 * deletion still holds them. Nothing re-applied the registry afterwards, so a person who deleted an
 * account and then restored an older backup got it back. This pins the step that closes that: the
 * refs are read from the audit rows before the replace, and every registry line that deletes or
 * anonymises is re-applied to the restored data.
 *
 * The match is by hashing a row's own key value with the same `accountRef` the deletion wrote, which
 * is the only thing that can work: the audit row never carries the account id, and after a deletion
 * the id exists nowhere.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getRawDb, initDb, type RawSqliteHandle } from '../src/index'
import { accountRef } from '../src/repos/account-deletion'
import { reapplyRecordedDeletions, recordedDeletionRefs } from '../src/restore-deletions'

const ACCOUNT = 'account-restored'
const OTHER = 'account-untouched'
const REF = accountRef(ACCOUNT)

/** A registry line that removes the row, and one that keeps it with the identifier replaced. */
const DELETE_TABLE = 'course_notification_levels'
const ANONYMISE_TABLE = 'comment_reactions'

let raw: RawSqliteHandle

beforeAll(async () => {
  await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-restore-deletions-')), 'restore.db') })
  raw = getRawDb()
  // The fixture rows are about matching, not about what references what: a parent row for every
  // foreign key would be a second test.
  raw.pragma('foreign_keys = OFF')
})

/**
 * A row in a registry table for one account, filled from the table's own schema: the key column is
 * the account, every other NOT NULL column gets a value of its type, and anything with a default or
 * a primary-key role is left to the database.
 */
function insertFor(table: string, key: string, account: string): void {
  const columns = raw.pragma(`table_info("${table}")`) as {
    name: string
    type: string
    notnull: number
    dflt_value: string | null
    pk: number
  }[]
  const filled = columns.filter(
    (column) =>
      column.name !== key &&
      column.notnull === 1 &&
      column.dflt_value === null &&
      // An integer primary key is the rowid: the database assigns it, so filling it collides.
      !(column.pk > 0 && column.type.toUpperCase().includes('INT')),
  )
  const names = [key, ...filled.map((column) => column.name)]
  const values = [
    account,
    ...filled.map((column) => (column.type.toUpperCase().includes('INT') ? 1 : 'x')),
  ]
  raw
    .prepare(
      `INSERT INTO "${table}" (${names.map((name) => `"${name}"`).join(', ')}) VALUES (${names
        .map(() => '?')
        .join(', ')})`,
    )
    .run(...values)
}

const countFor = (table: string, key: string, value: string): number =>
  Number(
    (
      raw.prepare(`SELECT COUNT(*) AS n FROM "${table}" WHERE "${key}" = ?`).get(value) as {
        n: number
      }
    ).n,
  )

describe('re-applying a recorded deletion after a restore', () => {
  it('removes the deleted rows, re-anonymises the kept ones, and leaves everyone else alone', () => {
    insertFor(DELETE_TABLE, 'user_id', ACCOUNT)
    insertFor(DELETE_TABLE, 'user_id', OTHER)
    insertFor(ANONYMISE_TABLE, 'user_id', ACCOUNT)
    insertFor(ANONYMISE_TABLE, 'user_id', OTHER)
    raw
      .prepare(
        `INSERT INTO deletion_audit (id, account_ref, at, counts_json, backup_generation)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run('audit-1', REF, new Date().toISOString(), '{}', 'gen-before')

    const refs = recordedDeletionRefs(raw)
    expect(refs).toEqual([REF])

    const report = reapplyRecordedDeletions(refs, raw)
    expect(report.refs).toBe(1)
    expect(report.rows).toBe(2)
    expect(report.reApplied.map((line) => [line.table, line.action, line.rows]).sort()).toEqual([
      [ANONYMISE_TABLE, 'anonymise', 1],
      [DELETE_TABLE, 'delete', 1],
    ])

    // The deleted row is gone, the anonymised one is back under the ref, and neither touched the
    // other account's row.
    expect(countFor(DELETE_TABLE, 'user_id', ACCOUNT)).toBe(0)
    expect(countFor(DELETE_TABLE, 'user_id', OTHER)).toBe(1)
    expect(countFor(ANONYMISE_TABLE, 'user_id', REF)).toBe(1)
    expect(countFor(ANONYMISE_TABLE, 'user_id', ACCOUNT)).toBe(0)
    expect(countFor(ANONYMISE_TABLE, 'user_id', OTHER)).toBe(1)

    // Idempotent: a second run matches nothing, so a restore that runs twice cannot keep rewriting.
    expect(reapplyRecordedDeletions(refs, raw).rows).toBe(0)
  })

  it('does nothing at all when the install recorded no deletion', () => {
    expect(reapplyRecordedDeletions([], raw)).toEqual({ refs: 0, reApplied: [], rows: 0 })
  })

  it('refuses a ref that is not the shape a deletion writes', () => {
    expect(recordedDeletionRefs(raw).every((ref) => /^anon-[0-9a-f]{20}$/.test(ref))).toBe(true)
    expect(reapplyRecordedDeletions(['account-restored'], raw).rows).toBe(0)
  })
})
