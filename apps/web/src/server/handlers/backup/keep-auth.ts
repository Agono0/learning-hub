/**
 * A Full Replace must not change who can sign in to this install.
 *
 * Seven tables decide that and every one is device-local by design (`sync.ts` SKIP_TABLES says
 * so), but the backup list (`DEVICE_LOCAL_TABLES`) does not name them, so a replace deleted this
 * device's rows and inserted the file's:
 * - `user_sessions`: a session in the file authenticated here (the lookup is by token hash alone),
 *   an ended session came back, and a file with no session for this device signed the learner out.
 * - `owner_identity`: the file chose which actor owns the install.
 * - `owner_pairings`, `owner_pairing_failures`: the file could carry a pairing code hash that
 *   makes an owner, or clear the lockout.
 * - `api_keys`: key hashes and scopes came from the file, and revoked keys came back.
 * - `install_secrets`: signing secrets came from the file.
 * This wrapper keeps this device's rows in those tables exactly as they were and drops what the
 * file carried for them. A restore never changes who can sign in.
 *
 * It also re-applies the deletions the install has completed, because a replace puts back the rows a
 * completed deletion had removed: a backup taken before a deletion still holds that data (REL-1906
 * rule 1), and a restore from it re-applies the registry on the restored data before the restore
 * counts as complete (rule 3). The refs are read before the replace and re-applied after it, and the
 * report travels with the response so the caller can say what was not brought back (rule 4).
 */
import { restoreAll } from '@learning-hub/db/backup'
import { getRawDb } from '@learning-hub/db/client'
import {
  recordedDeletionRefs,
  reapplyRecordedDeletions,
  type RestoreDeletionReport,
} from '@learning-hub/db/restore-deletions'
import {
  recordedPagePurges,
  reapplyRecordedPagePurges,
  type RestorePurgeReport,
} from '@learning-hub/db/restore-purges'

type Row = Record<string, unknown>

/**
 * Tables a restore must leave alone. The six auth tables are in `sync.ts` SKIP_TABLES for the same
 * reason: they decide who can sign in to this device, and a file must not.
 *
 * `deletion_audit` is kept for the other direction: it is the ledger of what this install deleted,
 * and a replace that dropped it would leave the install unable to say a deletion ever happened, so
 * neither this restore nor a later one could re-apply it (#3811, REL-1906 rule 5).
 *
 * `page_purges` is kept for the same reason (#6092): a purged page is deleted forever, and a backup
 * taken before the purge still holds it. Keeping the ledger means the restore knows what the install
 * purged and can take those pages back out of the restored data, which a restore that dropped the
 * ledger could not.
 */
export const RESTORE_KEEPS_TABLES = [
  'user_sessions',
  'owner_identity',
  'owner_pairings',
  'owner_pairing_failures',
  'api_keys',
  'install_secrets',
  'deletion_audit',
  'page_purges',
] as const

export function restoreKeepingAuth(
  payload: unknown,
): ReturnType<typeof restoreAll> & {
  deletions: RestoreDeletionReport
  purges: RestorePurgeReport
} {
  const raw = getRawDb()
  // Read before the replace: the audit rows live in the file being replaced, so afterwards the
  // install would no longer know that anything had been deleted (#3811).
  const deletedRefs = recordedDeletionRefs(raw)
  // Read before the replace for the same reason: the ledger is kept, but the read has to happen
  // against the install's own rows rather than the file's.
  const purges = recordedPagePurges(raw)
  const present = RESTORE_KEEPS_TABLES.filter(
    (t) =>
      raw.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(t) !==
      undefined,
  )
  const kept = new Map<string, Row[]>(
    present.map((t) => [t, raw.prepare(`SELECT * FROM "${t}"`).all() as Row[]]),
  )
  const result = restoreAll(payload)
  raw
    .transaction(() => {
      raw.pragma('defer_foreign_keys = ON')
      for (const t of present) {
        raw.prepare(`DELETE FROM "${t}"`).run()
        const cols = (raw.pragma(`table_info("${t}")`) as { name: string }[]).map((c) => c.name)
        const insert = raw.prepare(
          `INSERT INTO "${t}" (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
        )
        for (const row of kept.get(t)!) insert.run(...cols.map((c) => row[c] ?? null))
      }
    })
    .immediate()
  // A restore does not undo a deletion. The re-application reads the fresh handle, because the
  // replace reopens the database and the one captured above is no longer the live one.
  const deletions = reapplyRecordedDeletions(deletedRefs)
  // A restore does not undo a purge either: a purged page the file brought back goes out again, by
  // the same route a purge takes, and the report says which ones (#6092).
  const reappliedPurges = reapplyRecordedPagePurges(purges)
  return { ...result, deletions, purges: reappliedPurges }
}
