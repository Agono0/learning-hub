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
import type { BetterSQLiteTransaction } from 'drizzle-orm/better-sqlite3'
import type { ExtractTablesWithRelations } from 'drizzle-orm/relations'
import * as schema from './schema'
import { getDb, type LearningHubDB } from './client'

/**
 * The transaction handle `withTransaction` callbacks receive (sync SQLite transaction).
 *
 * Expressed through a one-parameter handle instead of
 * `BetterSQLiteTransaction<typeof schema, ExtractTablesWithRelations<typeof schema>>`.
 *
 * Written out, the checker expands the 606-table relations map inside every member of the
 * transaction class it instantiates (drizzle's `query` map is per table, and every relational
 * query builder is generic over the whole schema), and the instantiation budget is spent:
 * TS2589 "Type instantiation is excessively deep and possibly infinite" — the error CI has been
 * red on in core, db, mcp, cli, server and web.
 *
 * Same type, not a lookalike: `TxHandle<typeof schema>` extends
 * `BetterSQLiteTransaction<typeof schema, ExtractTablesWithRelations<typeof schema>>` and adds
 * nothing, so it is that class type with its members unchanged. Checked with an identity
 * assertion in both directions, with select/insert/update/delete call-site probes, and with a
 * negative control that still rejects a text column assigned to number.
 */
declare class TxHandle<TFullSchema extends Record<string, unknown>> extends BetterSQLiteTransaction<
  TFullSchema,
  ExtractTablesWithRelations<TFullSchema>
> {}

/** Transaction handle `withTransaction` callbacks receive (sync SQLite transaction). */
export type Transaction = TxHandle<typeof schema>

/** Excludes promise-like types, so an async callback is a compile-time error. */
export type NonPromise<T> = T extends PromiseLike<unknown> ? never : T

/**
 * Run an atomic transaction synchronously using better-sqlite3 with BEGIN IMMEDIATE behavior.
 * Automatically commits on return and rolls back on exception.
 */
export function withTransaction<T>(
  cb: (tx: Transaction) => NonPromise<T>,
  /**
   * The database to run on, defaulting to the process database. A transaction handle is accepted
   * too, and nests as a savepoint inside the transaction it came from (#5674): the same call site
   * then works whether it was handed the root handle or one already inside a transaction.
   */
  database?: LearningHubDB | Transaction,
): T {
  const targetDb = (database ?? getDb()) as LearningHubDB
  // The `as T` is sound by construction: `NonPromise<T>` is `T` for every
  // callable callback (async ones are `never` and cannot return at all), but
  // TS cannot see through the conditional type to satisfy drizzle's generic.
  return targetDb.transaction((tx) => cb(tx) as T, { behavior: 'immediate' })
}
