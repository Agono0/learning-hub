/**
 * The backup a learner downloads must not carry credentials.
 *
 * `backupAll()` dumps every table the backup list does not name, and the auth tables were not
 * named, so every backup file held session token hashes, API key hashes, pairing code hashes and
 * the `install_secrets` values (webhook signing secrets) in plain JSON. This blanks those tables
 * the same way `backupAll()` already blanks the device-local ones, and restamps the checksum so
 * the file still verifies. The durable fix is naming these tables in `DEVICE_LOCAL_TABLES`
 * (`packages/db/src/backup.ts`); once that lands this filter does nothing and can go.
 */
import { backupAll, type BackupFile } from '@learning-hub/db/backup'
// Not re-exported from the db package index, which open PRs also edit, so reached by path.
import { computeBackupChecksum } from '../../../../../../packages/db/src/backup-checksum'
import { RESTORE_KEEPS_TABLES } from './keep-auth'

export function exportableBackup(): BackupFile {
  const out = backupAll()
  for (const t of RESTORE_KEEPS_TABLES) if (t in out.tables) out.tables[t] = []
  out.checksum = computeBackupChecksum(out.tables)
  return out
}
