/**
 * A restore from a backup that predates a deletion re-applies the deletion (spec 22.17, REL-1906
 * rules 3 and 4), and says what it could not bring back.
 *
 * A Full Replace puts the file's rows back, including rows a completed deletion had removed, so a
 * person who deleted their account and then restored an older backup would get it back. The registry
 * still says those rows are gone, so the restore is only complete once the registry has been
 * re-applied to the restored data. This module is that step, and it is the caller `restorePlan`
 * never had: the plan names the accounts that have to be re-applied, and this re-applies them.
 *
 * The audit row carries the irreversible ref, never the account id, and the id is gone by the time a
 * restore runs. So a row in the restored copy is matched by hashing its own key value with the same
 * `accountRef` the deletion wrote. Nothing here needs the id of a deleted account, which no longer
 * exists anywhere, and no row is matched by anything a person could type.
 *
 * Only `delete` and `anonymise` lines are re-applied. A `keep_for_retention` row was kept on
 * purpose and the backup's copy of it is the same record, so touching it would lose what the
 * deletion promised to keep. An `anonymise` row is rewritten rather than removed: the identifier is
 * replaced with the ref again, because restoring the file brought the original value back.
 */
import { DELETION_INVENTORY } from './deletion-inventory'
import { accountRef } from './repos/account-deletion'
import { getRawDb, type RawSqliteHandle } from './client'

/** The shape a recorded ref has: nothing else is ever matched. */
const REF_SHAPE = /^anon-[0-9a-f]{20}$/

export interface ReappliedDeletion {
  readonly table: string
  readonly action: 'delete' | 'anonymise'
  /** The recorded refs whose rows this table held. */
  readonly accountRefs: readonly string[]
  readonly rows: number
}

export interface RestoreDeletionReport {
  /** How many recorded refs the restore re-applied. */
  readonly refs: number
  /** The tables that held rows for them, with what happened to each. */
  readonly reApplied: readonly ReappliedDeletion[]
  readonly rows: number
}

/** Rule 7 of REL-1902 again: a table or column outside the registry never reaches a statement. */
function quote(identifier: string): string {
  if (!/^[a-z_][a-z0-9_]*$/.test(identifier)) {
    throw new Error(`restore: ${identifier} is not an identifier this module may write`)
  }
  return `"${identifier}"`
}

/**
 * The refs a completed deletion recorded, read from the database the restore is about to replace.
 *
 * This has to run before the replace: the audit rows live in the file being replaced, so after it
 * the install no longer knows that anything was deleted.
 */
export function recordedDeletionRefs(raw: RawSqliteHandle = getRawDb()): string[] {
  const rows = raw.prepare('SELECT DISTINCT account_ref AS ref FROM deletion_audit').all() as {
    ref: string
  }[]
  return rows.map((row) => row.ref).filter((ref) => REF_SHAPE.test(ref))
}

/**
 * Re-apply the recorded deletions to the data a restore has just put back. Idempotent: a row already
 * deleted is not there to match, and a row already anonymised carries the ref, which hashes to
 * itself no more than once - `accountRef` of a ref is not that ref, so the second run matches
 * nothing.
 */
export function reapplyRecordedDeletions(
  refs: readonly string[],
  raw: RawSqliteHandle = getRawDb(),
): RestoreDeletionReport {
  const wanted = new Set(refs.filter((ref) => REF_SHAPE.test(ref)))
  if (wanted.size === 0) return { refs: 0, reApplied: [], rows: 0 }
  const reApplied: ReappliedDeletion[] = []
  raw
    .transaction(() => {
      raw.pragma('defer_foreign_keys = ON')
      for (const entry of DELETION_INVENTORY) {
        if (entry.action !== 'delete' && entry.action !== 'anonymise') continue
        const table = quote(entry.table)
        const key = quote(entry.key)
        const rows = raw
          .prepare(`SELECT rowid AS rowid, ${key} AS value FROM ${table} WHERE ${key} IS NOT NULL`)
          .all() as { rowid: number; value: string }[]
        const matched = new Set<string>()
        let touched = 0
        for (const row of rows) {
          const ref = accountRef(String(row.value))
          if (!wanted.has(ref)) continue
          matched.add(ref)
          const written =
            entry.action === 'delete'
              ? raw.prepare(`DELETE FROM ${table} WHERE rowid = ?`).run(row.rowid)
              : raw.prepare(`UPDATE ${table} SET ${key} = ? WHERE rowid = ?`).run(ref, row.rowid)
          touched += Number(written.changes ?? 0)
        }
        if (touched > 0)
          reApplied.push({
            table: entry.table,
            action: entry.action,
            accountRefs: [...matched].sort(),
            rows: touched,
          })
      }
    })
    .immediate()
  return {
    refs: wanted.size,
    reApplied,
    rows: reApplied.reduce((total, line) => total + line.rows, 0),
  }
}
