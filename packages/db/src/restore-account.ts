/**
 * A deleted account brought back from a backup that still holds it (#3811, REL-1906).
 *
 * The app states one promise about backups: a backup taken before a deletion holds that data until
 * the window expires (`core/deletion/restore.ts`, rule 2). Nothing performed the other half of it,
 * so somebody who deleted an account and then asked for it back was told a window exists with no
 * mechanism behind it. This module is that mechanism: it reads the deletion ledger by the
 * irreversible ref the audit row carries, takes the backup generation recorded at deletion time,
 * and puts back the rows the deletion removed.
 *
 * What it restores, and what it will not:
 *
 *   - a `delete` line's rows come back, matched by hashing each row's own key value with the same
 *     `accountRef` the deletion wrote. The audit row never carries the account id and the id exists
 *     nowhere after a deletion, so the hash is the only match that can work, and it is the same one
 *     `restore-deletions.ts` uses in the other direction;
 *   - an `anonymise` line is never reverted. Anonymising is one way: the surviving row no longer
 *     holds the person's data, and rewriting it would write a different record rather than restore
 *     the old one. Those tables are named in the report instead of being silently skipped;
 *   - a `keep_for_retention` line was kept on purpose, so the row is still in the live database and
 *     is left exactly as it is.
 *
 * The ledger is not a record of history that a restore may quietly contradict: a restore removes
 * the account's `deletion_audit` row, because that row is the statement "this deletion stands" and
 * after a restore it does not. The `deletion_runs` row keeps the run's counts and stays.
 *
 * The authority to run this is the operator's, and it is a command rather than a route
 * (`apps/cli/src/commands/system.ts`): whoever can run it already holds the database file, and no
 * session or API key can reach it.
 */
import { DELETION_INVENTORY } from './deletion-inventory'
import { accountRef } from './repos/account-deletion'
import { assertBackupChecksum, backupFileSchema, type BackupFile } from './backup'
import { getRawDb, type RawSqliteHandle } from './client'

/** The shape a recorded ref has: nothing else is ever matched. */
const REF_SHAPE = /^anon-[0-9a-f]{20}$/

type Row = Record<string, unknown>

/** One completed deletion, as the ledger holds it. */
export interface AccountAuditRow {
  readonly ref: string
  readonly at: string
  /** The backup generation that was current when the run finished (REL-1906 rule 5). */
  readonly backupGeneration: string
  readonly counts: Readonly<Record<string, number>>
}

/** Why a restore did not run at all. Each one is a sentence the operator can act on. */
export type AccountRestoreRefusal =
  'bad-ref' | 'no-audit' | 'backup-after-deletion' | 'no-account-data'

export interface RestoredTableLine {
  readonly table: string
  readonly key: string
  /** Rows the restore put back. */
  readonly rows: number
  /** Rows the insert left alone because a row with that id is already there. */
  readonly skipped: number
  /** Rows the database refused, with the first refusal's sentence in the report's notes. */
  readonly failed: number
}

export interface NotRestoredTableLine {
  readonly table: string
  readonly key: string
  /** Rows the backup holds for this ref, which the restore may not put back. */
  readonly rows: number
  readonly reason: 'anonymised' | 'kept-for-retention'
}

export interface AccountRestoreReport {
  readonly ref: string
  readonly dryRun: boolean
  readonly refused: AccountRestoreRefusal | null
  /** The sentence the operator reads when `refused` is set, or null. */
  readonly refusal: string | null
  /** The deletion's recorded time, when the ledger has it. */
  readonly deletedAt: string | null
  /** The generation the deletion recorded, which is what the restore is checked against. */
  readonly backupGeneration: string
  readonly backupExportedAt: string
  readonly restored: readonly RestoredTableLine[]
  /** Tables whose rows cannot come back, with how many the backup holds for this ref. */
  readonly cannotRestore: readonly NotRestoredTableLine[]
  /** Registry tables the deletion removed that hold no row for this ref in this backup. */
  readonly notInBackup: readonly string[]
  readonly rows: number
  /** What happened to the ledger row: removed by a real restore, kept by a dry run or a refusal. */
  readonly ledger: 'kept' | 'removed'
  readonly notes: readonly string[]
}

/** The audit row for a ref, newest first: the same row the run wrote when the account went. */
export function readAccountAudit(
  ref: string,
  raw: RawSqliteHandle = getRawDb(),
): AccountAuditRow | null {
  if (!REF_SHAPE.test(ref)) return null
  const row = raw
    .prepare(
      `SELECT account_ref AS ref, at AS at, backup_generation AS backupGeneration,
              counts_json AS countsJson
         FROM deletion_audit
        WHERE account_ref = ?
        ORDER BY at DESC
        LIMIT 1`,
    )
    .get(ref) as
    { ref: string; at: string; backupGeneration: string; countsJson: string } | undefined
  if (!row) return null
  let counts: Record<string, number> = {}
  try {
    const parsed: unknown = JSON.parse(row.countsJson || '{}')
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      counts = Object.fromEntries(
        Object.entries(parsed as Record<string, unknown>).filter(
          (entry): entry is [string, number] => typeof entry[1] === 'number',
        ),
      )
    }
  } catch {
    // A ledger row whose counts are unreadable is still a deletion record: the restore needs the
    // ref and the time, not the counts, and refusing here would strand the account over a display
    // detail.
    counts = {}
  }
  return { ref: row.ref, at: row.at, backupGeneration: row.backupGeneration, counts }
}

/** The envelope, checked with the same schema the whole-database restore uses. */
function asBundle(bundle: unknown): BackupFile {
  const parsed = backupFileSchema.parse(bundle)
  assertBackupChecksum(parsed)
  return parsed as BackupFile
}

/** A row belongs to the deleted account when its own key value hashes to the recorded ref. */
function rowsFor(rows: readonly Row[] | undefined, key: string, ref: string): Row[] {
  if (!rows) return []
  return rows.filter((row) => {
    if (!row || typeof row !== 'object') return false
    const value = row[key]
    if (value === null || value === undefined) return false
    return accountRef(String(value)) === ref
  })
}

/**
 * What a restore of this ref from this backup would do, decided before anything is written.
 *
 * Pure: it reads the ledger row it is handed and the envelope it is handed, so the same decision
 * runs in the command, in a test, and in the dry run the operator is told to try first.
 */
export function planAccountRestore(input: {
  readonly ref: string
  readonly audit: AccountAuditRow | null
  readonly bundle: BackupFile
}): AccountRestoreReport {
  const { ref, audit, bundle } = input
  const base = {
    ref,
    dryRun: true,
    deletedAt: audit?.at ?? null,
    backupGeneration: audit?.backupGeneration ?? 'none',
    backupExportedAt: bundle.exportedAt,
    restored: [] as RestoredTableLine[],
    cannotRestore: [] as NotRestoredTableLine[],
    notInBackup: [] as string[],
    rows: 0,
    ledger: 'kept' as const,
    notes: [] as string[],
  }
  if (!REF_SHAPE.test(ref)) {
    return {
      ...base,
      refused: 'bad-ref',
      refusal: `"${ref}" is not the shape a deletion records. The ref is "anon-" and twenty hex characters, and the deletion screen shows it.`,
    }
  }
  if (!audit) {
    return {
      ...base,
      refused: 'no-audit',
      refusal:
        'This install has no completed deletion recorded for that ref, so there is nothing to bring back.',
    }
  }
  if (bundle.exportedAt > audit.at) {
    return {
      ...base,
      refused: 'backup-after-deletion',
      refusal: `That backup was taken ${bundle.exportedAt}, after the deletion at ${audit.at}, so it cannot hold the account's data. Restore a backup taken before the deletion.`,
    }
  }

  const restored: RestoredTableLine[] = []
  const cannotRestore: NotRestoredTableLine[] = []
  const notInBackup: string[] = []
  const tables = bundle.tables as Record<string, Row[]>
  for (const entry of DELETION_INVENTORY) {
    const rows = rowsFor(tables[entry.table], entry.key, ref)
    if (entry.action === 'delete') {
      if (rows.length === 0) notInBackup.push(entry.table)
      else
        restored.push({
          table: entry.table,
          key: entry.key,
          rows: rows.length,
          skipped: 0,
          failed: 0,
        })
      continue
    }
    if (entry.action === 'anonymise' && rows.length > 0) {
      cannotRestore.push({
        table: entry.table,
        key: entry.key,
        rows: rows.length,
        reason: 'anonymised',
      })
      continue
    }
    if (entry.action === 'keep_for_retention' && rows.length > 0) {
      cannotRestore.push({
        table: entry.table,
        key: entry.key,
        rows: rows.length,
        reason: 'kept-for-retention',
      })
    }
  }

  // A workspace the deletion kept for the window has no registry line, so the plan names it itself
  // (#8156). The marker check belongs to the apply, where the live row can be read; this counts the
  // candidates the backup holds, and the report says so.
  const keptWorkspaces = keptWorkspaceRows(tables, ref)
  if (keptWorkspaces.length > 0)
    restored.push({
      table: 'workspaces',
      key: 'created_by',
      rows: keptWorkspaces.length,
      skipped: 0,
      failed: 0,
    })

  const rows = restored.reduce((total, line) => total + line.rows, 0)
  const notes: string[] = []
  if (rows === 0) {
    return {
      ...base,
      restored,
      cannotRestore,
      notInBackup,
      refused: 'no-account-data',
      refusal:
        "That backup holds no row this account owned in any table the deletion removed. Either it predates the account or it is not this install's backup.",
    }
  }
  notes.push(
    `The backup was taken ${bundle.exportedAt}, before the deletion at ${audit.at}, so it holds the rows the deletion removed.`,
  )
  if (keptWorkspaces.length > 0) {
    notes.push(
      `${keptWorkspaces.length} workspace(s) this account created were kept for the window and marked read-only-deleting; a restore hands back the ones that still carry that marker and the ref, and leaves one marked for any other reason alone (#8156).`,
    )
  }
  if (audit.backupGeneration !== 'none') {
    notes.push(
      `The deletion recorded backup generation ${audit.backupGeneration}; the restored data comes from the backup you passed, so check it is that generation or older.`,
    )
  }
  if (cannotRestore.some((line) => line.reason === 'anonymised')) {
    notes.push(
      `${cannotRestore.filter((line) => line.reason === 'anonymised').length} table(s) cannot come back: their rows were anonymised rather than deleted, and anonymising is one way. The report names them.`,
    )
  }
  if (notInBackup.length > 0) {
    notes.push(
      `${notInBackup.length} table(s) the deletion removed hold nothing for this account in that backup, so they come back empty.`,
    )
  }
  notes.push(
    'A restore removes the deletion record, because the deletion no longer stands. A later restore of a backup taken before the deletion brings that record back with the data, and the deletion is re-applied then (#6092 owns that policy).',
  )
  return { ...base, restored, cannotRestore, notInBackup, rows, notes }
}

/**
 * The kept workspaces a restore can hand back (#8156).
 *
 * #6163 keeps a workspace whose creator was the last member for the window, marks it
 * `read-only-deleting` and replaces `created_by` with the ref the deletion writes. Neither half is
 * reverted by a registry line, because the row is not in `DELETION_INVENTORY` at all: what happens
 * to it depends on who is still in it.
 *
 * The backup holds the row as it was before the deletion, so a workspace whose `created_by` hashes to
 * this ref and whose state was not `read-only-deleting` is a candidate. The live row must still be
 * exactly what the deletion left - the ref, and that marker - so a workspace marked for any other
 * reason keeps its marker and is reported rather than cleared.
 */
function keptWorkspaceRows(tables: Record<string, Row[]>, ref: string): Row[] {
  return (tables['workspaces'] ?? []).filter((row) => {
    const created = row['created_by']
    if (typeof created !== 'string' || created === ref) return false
    if (row['state'] === 'read-only-deleting') return false
    return accountRef(created) === ref
  })
}

/** Revert the deletion's own marker and ref, and only those, on a workspace it kept. */
function handBackKeptWorkspaces(
  tables: Record<string, Row[]>,
  ref: string,
  raw: RawSqliteHandle,
): { handedBack: number; leftAlone: number } {
  const candidates = keptWorkspaceRows(tables, ref)
  if (candidates.length === 0) return { handedBack: 0, leftAlone: 0 }
  const read = raw.prepare(
    'SELECT created_by AS createdBy, state AS state, deleted_at AS deletedAt FROM workspaces WHERE id = ?',
  )
  const clear = raw.prepare(
    `UPDATE workspaces SET created_by = ?, state = ?
      WHERE id = ? AND created_by = ? AND state = 'read-only-deleting' AND deleted_at IS NULL`,
  )
  let handedBack = 0
  let leftAlone = 0
  for (const row of candidates) {
    const id = row['id']
    if (typeof id !== 'string') continue
    const live = read.get(id) as
      | { createdBy: string | null; state: string; deletedAt: string | null }
      | undefined
    // A purged row is not handed back: the purge deleted the tenant and released the slug, so
    // clearing its marker would produce an empty workspace nobody asked for (#8156).
    if (
      !live ||
      live.createdBy !== ref ||
      live.state !== 'read-only-deleting' ||
      live.deletedAt !== null
    ) {
      leftAlone += 1
      continue
    }
    const state = typeof row['state'] === 'string' && row['state'] !== '' ? row['state'] : 'active'
    handedBack += Number(clear.run(String(row['created_by']), state, id, ref).changes ?? 0)
  }
  return { handedBack, leftAlone }
}

/**
 * Put the account's rows back, in one transaction, and say what came back and what could not.
 *
 * `dryRun` reads and decides but writes nothing, which is what the command's `--dry-run` reports.
 * A second run of the same restore finds every row already there: the inserts are `OR IGNORE`, so a
 * restore that ran twice cannot duplicate a row or move a person's data to a second id.
 */
export function restoreAccountFromBackup(input: {
  readonly ref: string
  readonly bundle: unknown
  readonly raw?: RawSqliteHandle
  readonly dryRun?: boolean
}): AccountRestoreReport {
  const raw = input.raw ?? getRawDb()
  const bundle = asBundle(input.bundle)
  const audit = readAccountAudit(input.ref, raw)
  const plan = planAccountRestore({ ref: input.ref, audit, bundle })
  const dryRun = input.dryRun === true
  if (plan.refused || dryRun) return { ...plan, dryRun }

  const tables = bundle.tables as Record<string, Row[]>
  const restored: RestoredTableLine[] = []
  let firstFailure: string | null = null
  let ledger: 'kept' | 'removed' = 'kept'
  let workspacesLeftAlone = 0
  raw
    .transaction(() => {
      raw.pragma('defer_foreign_keys = ON')
      for (const entry of DELETION_INVENTORY) {
        if (entry.action !== 'delete') continue
        const rows = rowsFor(tables[entry.table], entry.key, input.ref)
        if (rows.length === 0) continue
        const columns = (raw.pragma(`table_info("${entry.table}")`) as { name: string }[]).map(
          (column) => column.name,
        )
        const usable = columns.filter((column) =>
          rows.some((row) => Object.prototype.hasOwnProperty.call(row, column)),
        )
        if (usable.length === 0) continue
        const insert = raw.prepare(
          `INSERT OR IGNORE INTO "${entry.table}" (${usable
            .map((column) => `"${column}"`)
            .join(', ')}) VALUES (${usable.map(() => '?').join(', ')})`,
        )
        let written = 0
        let skipped = 0
        let failed = 0
        for (const row of rows) {
          const values = usable.map((column) =>
            Object.prototype.hasOwnProperty.call(row, column) ? row[column] : null,
          )
          try {
            written += Number(insert.run(...values).changes ?? 0)
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error)
            // A row that is already there is the second run of the same restore, which is the
            // expected case. Anything else is the database refusing the row, and counting it as
            // "already there" would report a row as present when it is not.
            if (/UNIQUE constraint failed|PRIMARY KEY/i.test(message)) skipped += 1
            else {
              failed += 1
              if (firstFailure === null) firstFailure = `${entry.table}: ${message}`
            }
          }
        }
        restored.push({
          table: entry.table,
          key: entry.key,
          rows: written,
          skipped,
          failed,
        })
      }
      // The kept workspace the deletion left behind (#8156): the row is not in the registry, so the
      // restore reverts the two columns the deletion wrote rather than inserting a row.
      const kept = handBackKeptWorkspaces(tables, input.ref, raw)
      workspacesLeftAlone = kept.leftAlone
      if (kept.handedBack + kept.leftAlone > 0)
        restored.push({
          table: 'workspaces',
          key: 'created_by',
          rows: kept.handedBack,
          skipped: kept.leftAlone,
          failed: 0,
        })
      // The ledger row says "this deletion stands". After a restore it does not, and a row that
      // stayed would make the next backup restore delete the account again.
      raw.prepare('DELETE FROM deletion_audit WHERE account_ref = ?').run(input.ref)
      ledger = 'removed'
    })
    .immediate()

  const rows = restored.reduce((total, line) => total + line.rows, 0)
  const notes = [...plan.notes]
  const failed = restored.reduce((total, line) => total + line.failed, 0)
  if (failed > 0) {
    notes.push(
      `${failed} row(s) the backup holds were refused by the database and did not come back` +
        (firstFailure ? ` (first: ${firstFailure}).` : '.'),
    )
  }
  if (workspacesLeftAlone > 0) {
    notes.push(
      `${workspacesLeftAlone} kept workspace(s) still carry a marker the deletion did not write, so the restore left them exactly as they were.`,
    )
  }
  return {
    ...plan,
    dryRun: false,
    restored,
    rows,
    ledger,
    notes,
  }
}
