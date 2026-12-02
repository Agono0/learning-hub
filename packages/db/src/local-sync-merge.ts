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
import type { SessionMergeExecutor } from '@learning-hub/core'
import type { MergeConflict } from './sync'
import { mergeBackupLogged } from './sync-report'
import type { RawSqliteHandle } from './index'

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
