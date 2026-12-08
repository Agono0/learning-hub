/**
 * A deleted account brought back from a backup that still holds it (#3811, REL-1906).
 *
 * The deletion ledger carries the ref, never the account id, so a restore matches a row by hashing
 * the row's own key value with the same `accountRef` the deletion wrote. These tests pin the four
 * things that decide whether the restore is honest: the refusals, that a dry run writes nothing,
 * that only `delete` lines come back while an anonymised row is named rather than reverted, and that
 * the ledger stops claiming a deletion that no longer stands.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { getRawDb, initDb, type RawSqliteHandle } from '../src/index'
import { accountRef } from '../src/repos/account-deletion'
import { readAccountAudit, restoreAccountFromBackup } from '../src/restore-account'

const ACCOUNT = 'account-restored'
const OTHER = 'account-untouched'
const REF = accountRef(ACCOUNT)

/** A registry line that removes the row, and one that keeps it with the identifier replaced. */
const DELETE_TABLE = 'course_notification_levels'
const ANONYMISE_TABLE = 'comment_reactions'

const DELETED_AT = '2026-12-05T00:00:00.000Z'
const BEFORE = '2026-12-01T00:00:00.000Z'

let raw: RawSqliteHandle

beforeAll(async () => {
  await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-restore-account-')), 'restore.db') })
  raw = getRawDb()
  // The fixtures are about matching, not about what references what: a parent row for every
  // foreign key would be a second test.
  raw.pragma('foreign_keys = OFF')
})

beforeEach(() => {
  raw.prepare('DELETE FROM deletion_audit').run()
})

type Columns = {
  name: string
  type: string
  notnull: number
  dflt_value: string | null
  pk: number
}[]

/**
 * A full row for a table, filled from the table's own schema: the key column names the account,
 * every other NOT NULL column gets a value of its type, and a default or an integer primary key is
 * left to the database.
 */
function rowFor(table: string, key: string, account: string): Record<string, unknown> {
  const columns = raw.pragma(`table_info("${table}")`) as Columns
  const row: Record<string, unknown> = { [key]: account }
  for (const column of columns) {
    if (column.name === key) continue
    if (column.notnull !== 1 || column.dflt_value !== null) continue
    if (column.pk > 0 && column.type.toUpperCase().includes('INT')) continue
    row[column.name] = column.type.toUpperCase().includes('INT')
      ? 1
      : column.pk > 0
        ? `id-${account}`
        : 'x'
  }
  return row
}

/** Insert the row the way the deletion run would have left it absent: this is the live database. */
function insertRow(table: string, row: Record<string, unknown>): void {
  const columns = Object.keys(row)
  raw
    .prepare(
      `INSERT INTO "${table}" (${columns.map((name) => `"${name}"`).join(', ')}) VALUES (${columns
        .map(() => '?')
        .join(', ')})`,
    )
    .run(...columns.map((name) => row[name]))
}

const countFor = (table: string, key: string, value: string): number =>
  Number(
    (
      raw.prepare(`SELECT COUNT(*) AS n FROM "${table}" WHERE "${key}" = ?`).get(value) as {
        n: number
      }
    ).n,
  )

function recordDeletion(input: { ref?: string; at?: string; generation?: string } = {}): void {
  raw
    .prepare(
      `INSERT INTO deletion_audit (id, account_ref, at, counts_json, backup_generation)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(
      `audit-${Math.random().toString(16).slice(2)}`,
      input.ref ?? REF,
      input.at ?? DELETED_AT,
      '{}',
      input.generation ?? 'gen-before',
    )
}

/** The envelope a backup produces, with only the tables these tests care about. */
function bundle(input: {
  exportedAt?: string
  tables?: Record<string, Record<string, unknown>[]>
}): unknown {
  return {
    version: 1,
    exportedAt: input.exportedAt ?? BEFORE,
    tables: input.tables ?? {},
  }
}

describe('restoring a deleted account from a backup', () => {
  it('puts back the rows the deletion removed, names the anonymised table, and drops the ledger row', () => {
    insertRow(DELETE_TABLE, rowFor(DELETE_TABLE, 'user_id', OTHER))
    recordDeletion()
    const backup = bundle({
      tables: {
        [DELETE_TABLE]: [
          rowFor(DELETE_TABLE, 'user_id', ACCOUNT),
          rowFor(DELETE_TABLE, 'user_id', OTHER),
        ],
        [ANONYMISE_TABLE]: [rowFor(ANONYMISE_TABLE, 'user_id', ACCOUNT)],
      },
    })

    const report = restoreAccountFromBackup({ ref: REF, bundle: backup, raw })

    expect(report.refused).toBeNull()
    expect(report.dryRun).toBe(false)
    expect(report.ledger).toBe('removed')
    expect(report.restored.map((line) => [line.table, line.rows, line.failed])).toEqual([
      [DELETE_TABLE, 1, 0],
    ])
    expect(report.cannotRestore.map((line) => [line.table, line.reason])).toEqual([
      [ANONYMISE_TABLE, 'anonymised'],
    ])
    expect(report.rows).toBe(1)

    // The account's row is back, the other account's row was not duplicated, and the ledger no
    // longer claims a deletion that has been undone.
    expect(countFor(DELETE_TABLE, 'user_id', ACCOUNT)).toBe(1)
    expect(countFor(DELETE_TABLE, 'user_id', OTHER)).toBe(1)
    expect(readAccountAudit(REF, raw)).toBeNull()
  })

  it('writes nothing on a dry run and still says what would come back', () => {
    recordDeletion()
    const backup = bundle({
      tables: { [DELETE_TABLE]: [rowFor(DELETE_TABLE, 'user_id', ACCOUNT)] },
    })

    const report = restoreAccountFromBackup({ ref: REF, bundle: backup, raw, dryRun: true })

    expect(report.refused).toBeNull()
    expect(report.dryRun).toBe(true)
    expect(report.rows).toBe(1)
    expect(report.ledger).toBe('kept')
    expect(countFor(DELETE_TABLE, 'user_id', ACCOUNT)).toBe(0)
    expect(readAccountAudit(REF, raw)?.at).toBe(DELETED_AT)
  })

  it('refuses a backup taken after the deletion', () => {
    recordDeletion()
    const report = restoreAccountFromBackup({
      ref: REF,
      bundle: bundle({ exportedAt: '2026-12-06T00:00:00.000Z' }),
      raw,
    })
    expect(report.refused).toBe('backup-after-deletion')
    expect(report.restored).toEqual([])
    expect(readAccountAudit(REF, raw)).not.toBeNull()
  })

  it('refuses a ref this install has no completed deletion for', () => {
    const report = restoreAccountFromBackup({ ref: REF, bundle: bundle(), raw })
    expect(report.refused).toBe('no-audit')
    expect(report.refusal).toContain('no completed deletion')
  })

  it('refuses a ref that is not the shape a deletion writes', () => {
    const report = restoreAccountFromBackup({ ref: ACCOUNT, bundle: bundle(), raw })
    expect(report.refused).toBe('bad-ref')
  })

  it('refuses a backup that holds nothing this account owned', () => {
    recordDeletion()
    const report = restoreAccountFromBackup({
      ref: REF,
      bundle: bundle({ tables: { [DELETE_TABLE]: [rowFor(DELETE_TABLE, 'user_id', OTHER)] } }),
      raw,
    })
    expect(report.refused).toBe('no-account-data')
    expect(countFor(DELETE_TABLE, 'user_id', ACCOUNT)).toBe(0)
  })

  it('refuses a second run, because the first one removed the deletion record', () => {
    recordDeletion()
    const backup = bundle({
      tables: { [DELETE_TABLE]: [rowFor(DELETE_TABLE, 'user_id', ACCOUNT)] },
    })
    expect(restoreAccountFromBackup({ ref: REF, bundle: backup, raw }).ledger).toBe('removed')
    const second = restoreAccountFromBackup({ ref: REF, bundle: backup, raw })
    expect(second.refused).toBe('no-audit')
  })

  it('names the tables the deletion removed that the backup holds nothing for', () => {
    recordDeletion()
    const report = restoreAccountFromBackup({
      ref: REF,
      bundle: bundle({ tables: { [DELETE_TABLE]: [rowFor(DELETE_TABLE, 'user_id', ACCOUNT)] } }),
      raw,
    })
    expect(report.notInBackup.length).toBeGreaterThan(0)
    expect(report.notInBackup).not.toContain(DELETE_TABLE)
  })
})

/** A `workspaces` row with the id, creator and state a case needs. */
function workspaceRowFor(
  id: string,
  createdBy: string,
  state: string,
): Record<string, unknown> {
  const row = rowFor('workspaces', 'created_by', createdBy)
  row.id = id
  row.state = state
  row.slug = `slug-${id}`
  return row
}

const workspaceRow = (id: string) =>
  raw
    .prepare('SELECT created_by AS createdBy, state AS state FROM workspaces WHERE id = ?')
    .get(id) as { createdBy: string; state: string } | undefined

/**
 * The workspace #6163 kept for the window (#8156).
 *
 * A workspace whose creator was the last member is not in `DELETION_INVENTORY`: the deletion kept the
 * row, marked it `read-only-deleting` and replaced `created_by` with the ref. A restore has to revert
 * exactly those two things, and only on a row that still carries them - a workspace marked for any
 * other reason is not this deletion's to clear.
 */
describe('the workspace a deletion kept for the window (#8156)', () => {
  it('hands the owner back and clears the marker the deletion wrote', () => {
    recordDeletion()
    insertRow('workspaces', workspaceRowFor('ws-kept-1', REF, 'read-only-deleting'))
    const backup = bundle({
      tables: {
        workspaces: [workspaceRowFor('ws-kept-1', ACCOUNT, 'active')],
        [DELETE_TABLE]: [rowFor(DELETE_TABLE, 'user_id', ACCOUNT)],
      },
    })

    const report = restoreAccountFromBackup({ ref: REF, bundle: backup, raw })

    expect(report.refused).toBeNull()
    const line = report.restored.find((entry) => entry.table === 'workspaces')
    expect([line?.rows, line?.skipped]).toEqual([1, 0])
    expect(workspaceRow('ws-kept-1')).toEqual({ createdBy: ACCOUNT, state: 'active' })
  })

  it('leaves a workspace marked for another reason exactly as it was', () => {
    recordDeletion()
    insertRow('workspaces', workspaceRowFor('ws-other-marker', OTHER, 'read-only-deleting'))
    const backup = bundle({
      tables: {
        workspaces: [workspaceRowFor('ws-other-marker', ACCOUNT, 'active')],
        [DELETE_TABLE]: [rowFor(DELETE_TABLE, 'user_id', ACCOUNT)],
      },
    })

    const report = restoreAccountFromBackup({ ref: REF, bundle: backup, raw })

    const line = report.restored.find((entry) => entry.table === 'workspaces')
    expect([line?.rows, line?.skipped]).toEqual([0, 1])
    expect(workspaceRow('ws-other-marker')).toEqual({
      createdBy: OTHER,
      state: 'read-only-deleting',
    })
  })

  it('writes nothing on a dry run, and a kept workspace is enough for the restore to run at all', () => {
    recordDeletion()
    insertRow('workspaces', workspaceRowFor('ws-kept-2', REF, 'read-only-deleting'))
    const backup = bundle({
      tables: { workspaces: [workspaceRowFor('ws-kept-2', ACCOUNT, 'active')] },
    })

    const report = restoreAccountFromBackup({ ref: REF, bundle: backup, raw, dryRun: true })

    // Without the workspace line this backup holds no row in any registry table, which the plan
    // would refuse as `no-account-data`.
    expect(report.refused).toBeNull()
    expect(report.dryRun).toBe(true)
    expect(report.restored.map((entry) => entry.table)).toContain('workspaces')
    expect(workspaceRow('ws-kept-2')).toEqual({ createdBy: REF, state: 'read-only-deleting' })
  })
})
