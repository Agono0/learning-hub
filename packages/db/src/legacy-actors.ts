/**
 * One-time, explicit adoption of pre-auth rows (lane L5).
 *
 * Before sign-in existed, rows were filed under whatever actor id the client sent: the app's
 * constant `'local'`, and `'default'` in the curriculum routes. Nothing assigns those rows to the
 * owner silently. After the owner is paired, the person runs `auth adopt-legacy --from <id>` (or
 * the native screen) and this function rewrites exactly the registered columns from that id to
 * the owner's actor id, in one transaction, reporting how many rows each column changed.
 *
 * Each lane registers the columns that hold an actor/learner id for its own tables, here, next to
 * the migration that created them, instead of inventing its own rewrite. A column that is part of
 * a UNIQUE key with the owner's id already present is reported as a conflict and left alone.
 */
import { getDb, type LearningHubDB } from './index'
import { getOwnerActorId } from './repos/owner-auth'

export interface LegacyActorColumn {
  table: string
  column: string
  /** Why this column holds an actor id, for the report the person reads. */
  note: string
}

/** Lanes append here. Names are checked against the live schema before anything is touched. */
export const LEGACY_ACTOR_COLUMNS: LegacyActorColumn[] = []

export interface AdoptReport {
  from: string
  to: string
  changed: { table: string; column: string; rows: number }[]
  skipped: { table: string; column: string; reason: string }[]
}

const IDENT = /^[a-z_][a-z0-9_]*$/

export function adoptLegacyActor(
  input: { from: string; columns?: readonly LegacyActorColumn[] },
  opts: { db?: LearningHubDB } = {},
): AdoptReport {
  const db = opts.db ?? getDb()
  const owner = getOwnerActorId({ db })
  if (!owner) throw new Error('pair an owner before adopting legacy rows')
  const from = input.from.trim()
  if (!from || from === owner) throw new Error('nothing to adopt: pick an id other than the owner')
  const columns = input.columns ?? LEGACY_ACTOR_COLUMNS
  const raw = db.$client
  const report: AdoptReport = { from, to: owner, changed: [], skipped: [] }
  const run = raw.transaction(() => {
    for (const c of columns) {
      if (!IDENT.test(c.table) || !IDENT.test(c.column)) {
        report.skipped.push({ table: c.table, column: c.column, reason: 'invalid name' })
        continue
      }
      const cols = raw.prepare(`PRAGMA table_info("${c.table}")`).all() as { name: string }[]
      if (!cols.some((x) => x.name === c.column)) {
        report.skipped.push({ table: c.table, column: c.column, reason: 'column not found' })
        continue
      }
      try {
        const res = raw
          .prepare(`UPDATE "${c.table}" SET "${c.column}" = ? WHERE "${c.column}" = ?`)
          .run(owner, from)
        report.changed.push({ table: c.table, column: c.column, rows: res.changes })
      } catch (err) {
        report.skipped.push({
          table: c.table,
          column: c.column,
          reason: /UNIQUE/i.test(String(err))
            ? 'conflict with an existing owner row'
            : 'update failed',
        })
      }
    }
  })
  run()
  return report
}
