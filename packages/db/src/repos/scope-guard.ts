/**
 * Scope guards for upserts whose conflict target is not the column that decides who owns the row.
 *
 * An `onConflictDoUpdate` keyed on a client-chosen id reaches whatever row already holds that id,
 * whichever workspace, database or course it belongs to. When the update set also carries the
 * owning column, the row moves into the caller's scope; when it does not, the caller still rewrites
 * another tenant's row. Both are the same hole, so both take the same guard: read the row the
 * insert would conflict with, and refuse when it belongs to someone else.
 *
 * The `setWhere` on each fixed statement is the second half of the same guard. It makes the write
 * itself conditional on the existing row already being in scope, so a code path that forgets the
 * check still cannot reach across.
 */
import { eq, type SQL } from 'drizzle-orm'
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core'
import type { LearningHubDB } from '../client'

/** A row already exists under this key and it belongs to another scope. */
export class ScopeConflictError extends Error {
  readonly code = 'scope_conflict'

  constructor(
    readonly table: string,
    readonly expected: string,
    readonly found: string,
  ) {
    super(`${table}: the row under this key belongs to ${found}, not ${expected}`)
    this.name = 'ScopeConflictError'
  }
}

/**
 * Throws when the row the upsert would conflict with is outside the caller's scope. A missing row
 * is fine: the insert creates it in the caller's scope, which is what an upsert is for.
 */
export function assertScopeHeld(
  db: LearningHubDB,
  opts: {
    /** The table the upsert writes. */
    table: SQLiteTable
    /** Its name, for the error. */
    tableName: string
    /** The conflict target, as a where clause. `and()` can hand back undefined; that is fine. */
    key: SQL | undefined
    /** The column that decides the scope: workspace, owner, database, course. */
    column: SQLiteColumn
    /** The scope the caller is writing in. Null is a real scope on a nullable column. */
    expected: string | null
  },
): void {
  const row = db
    .select({ scope: opts.column })
    .from(opts.table)
    .where(opts.key)
    .get() as { scope: unknown } | undefined
  if (!row) return
  if (row.scope === opts.expected) return
  throw new ScopeConflictError(opts.tableName, String(opts.expected), String(row.scope))
}

/** The `setWhere` half of the guard, so a statement cannot update a row outside its scope. */
export function scopeHeld(column: SQLiteColumn, expected: string): SQL {
  return eq(column, expected)
}
