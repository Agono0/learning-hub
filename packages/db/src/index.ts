/**
 * Learning HUB — database client (driver-agnostic).
 *
 * The SAME schema/service code runs on two interchangeable raw SQLite handles:
 *   - 'better-sqlite3' (Node default): native sync driver, in Next 15/16's
 *     serverExternalPackages allowlist (no bundler fights).
 *   - 'sqlite-wasm'    (browser/worker): the better-sqlite3-compatible shim in
 *     ./driver/sqlite-wasm.ts over @sqlite.org/sqlite-wasm (loaded lazily, so
 *     Node consumers never touch the wasm glue).
 *
 * Both handles satisfy the structural RawSqliteHandle contract and are wrapped
 * with the stock drizzle-orm/better-sqlite3 driver (identical drizzle code path
 * for both — it only duck-types prepare()/transaction()), then get
 * ensureSchema + ensureCascadeForeignKeys + ensureViews applied on open.
 *
 * Zero import side effects: the `db` export is a lazy Proxy that resolves the
 * active instance on first property access. In Node that auto-inits
 * better-sqlite3 synchronously (zero-config, same behavior as before); in a
 * browser/worker call `await initDb({ driver: 'sqlite-wasm', path | bytes })`
 * first. The active instance is cached on globalThis across dev hot-reloads.
 */

// The connection and driver code lives in ./client so that a module needing only getDb() does not
// import every service and repo below. This barrel re-exports it unchanged.
export * from './client'
export * from './schema'
export * from './learner'
export * from './transaction'
export * from './review-service'
export * from './mastery-service'
export * from './backup'
export * from './backup-file'
export * from './backup-manifest'
export * from './backup-rotation'
export * from './sync'
export * from './sync-report'
export * from './deletion-log'
export * from './sync-status'
export * from './share-channel-sync'
export * from './share-channel-serve'
export * from './local-sync-merge'
export * from './cloud-sync'
export * from './starter-catalog'
export * from './repos'
export * from './limits'
/** Highest migration id in the list; declared in ./migrations so a consumer can skip this barrel. */
export { RepoError, repoError, REPO_ERROR_STATUS, repoErrorStatus } from './repo-error'
export { LATEST_MIGRATION_ID } from './migrations'
export * from './automation-engine'
export * from './webhook-delivery'
export * from './automation-executors'
export * from './legacy-actors'
export { createCardFromNote } from './repos/literature-note'
export * from './repos/schema-status'
export * from './seed-guard'
export * from './repos/feature-flags'
export * from './repos/teaching-systems'
export * from './repos/account-deletion'
export * from './repos/content-restore'
export * from './repos/content-scope'
export * from './deletion-inventory'
export * from './deletion-orphans'
export * from './deletion-revoke'
export * from './repos/template-updates'
export * from './repos/database-templates'
