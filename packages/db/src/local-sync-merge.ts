/**
 * Local sync merge binding (spec 26-local-sync LSYN-006): binds the existing `mergeBackup`
 * engine to the session merge adapter in `@learning-hub/core`.
 *
 * The adapter owns session-facing classification; this module only translates shapes:
 * `mergeBackupLogged` runs `mergeBackup` and leaves the merge report and its conflict rows, so a
 * session merge is recorded exactly like a cloud or file merge instead of merging silently.
 * `mergeBackup` already validates the payload before any write (schema path of the first
 * issue, unknown tables listed by name) and rolls back completely on failure, and its
 * `ValidationError` name is the contract the adapter keys on. The returned counts map
 * `rescheduledCards` to the report field the session summary reads as `cardsToReplay`
 * (LSYN-008 rule 3: replay happens after merge, outside the SQLite transaction).
 */
import { createSyncTableAllowlist } from '@learning-hub/core/local-sync/allowlist'
import { type SessionMergeExecutor } from '@learning-hub/core/local-sync/merge-adapter'
import { mergeBackupLogged } from './sync-report'
import { DEVICE_LOCAL_TABLES, KNOWN_TABLES } from './backup'
import type { MergeConflict } from './sync'
import type { RawSqliteHandle } from './client'

/**
 * An executor over one database handle. One session applies its change sets through one
 * executor; the handle defaults to the app database exactly like `mergeBackup` itself.
 */
export function createMergeBackupExecutor(
  database?: RawSqliteHandle,
  options: { onConflict?: (conflict: MergeConflict) => void } = {},
): SessionMergeExecutor {
  return {
    async merge(changeSet: unknown) {
      const result = await mergeBackupLogged(
        changeSet,
        'local-session',
        database,
        options.onConflict,
      )
      return {
        inserted: result.inserted,
        updated: result.updated,
        tombstoned: result.tombstoned,
        rescheduledCards: result.rescheduledCards,
      }
    },
  }
}

/**
 * The synced-table allowlist for a LAN session (spec 26 LSYN-034 rule 3), bound to this build's
 * schema. The allow side is every table the schema defines, because `backupAll` emits exactly
 * that set; an entry for a skipped table rides along and stays the merge engine's business. The
 * deny side is the device-local tables plus the two secret stores the engine skips, so neither
 * can carry rows across a session. Core keeps the fixed deny list; this function supplies the
 * schema-bound part so the two cannot drift apart in a hand-written constant.
 */
export function createLocalSyncTableAllowlist() {
  return createSyncTableAllowlist({
    syncedTables: KNOWN_TABLES,
    deviceLocalTables: [...DEVICE_LOCAL_TABLES, 'api_keys', 'install_secrets'],
  })
}
