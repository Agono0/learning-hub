/**
 * Learning HUB — standard transaction atomicity helpers.
 *
 * Transactions are strictly synchronous (better-sqlite3 AND the sqlite-wasm
 * shim share drizzle-orm/better-sqlite3's sync session, so the same contract
 * holds on both drivers).
 * Passing an async function throws `TypeError: Transaction function cannot return a promise`.
 * All asynchronous operations must precede withTransaction.
 *
 * Uses `{ behavior: 'immediate' }` (BEGIN IMMEDIATE) to acquire the write lock immediately,
 * preventing SQLite lock-upgrade deadlocks under concurrent multi-process access.
 */
import { getDb, type LearningHubDB } from './index'

/**
 * The transaction handle `withTransaction` callbacks receive (sync SQLite transaction).
 *
 * Derived from the database handle rather than written out as
 * `BetterSQLiteTransaction<typeof schema, ExtractTablesWithRelations<typeof schema>>`.
 * Written out, the second argument makes the checker expand the 600-table relations map inside
 * every member of the transaction class it instantiates, and the instantiation budget is spent:
 * TS2589 "Type instantiation is excessively deep and possibly infinite", in every workspace that
 * touches this file. Read off `LearningHubDB['transaction']`, the same class is instantiated the
 * way `drizzle()` and `LearningHubDB` already instantiate it, which the checker settles once, so
 * the map is never re-expanded. It is the same type, not a lookalike: it is the parameter type of
 * the very callback `withTransaction` passes to `targetDb.transaction`.
 */
export type Transaction = Parameters<Parameters<LearningHubDB['transaction']>[0]>[0]

/** Excludes promise-like types, so an async callback is a compile-time error. */
export type NonPromise<T> = T extends PromiseLike<unknown> ? never : T

/**
 * Run an atomic transaction synchronously using better-sqlite3 with BEGIN IMMEDIATE behavior.
 * Automatically commits on return and rolls back on exception.
 */
export function withTransaction<T>(
  cb: (tx: Transaction) => NonPromise<T>,
  database?: LearningHubDB,
): T {
  const targetDb: LearningHubDB = database ?? getDb()
  // The `as T` is sound by construction: `NonPromise<T>` is `T` for every
  // callable callback (async ones are `never` and cannot return at all), but
  // TS cannot see through the conditional type to satisfy drizzle's generic.
  return targetDb.transaction((tx) => cb(tx) as T, { behavior: 'immediate' })
}

/**
 * Alias for withTransaction.
 */
export const writeTransaction = withTransaction
