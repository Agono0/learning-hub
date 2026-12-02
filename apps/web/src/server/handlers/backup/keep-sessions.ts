/**
 * A Full Replace must not sign the learner out of the device they restored from.
 *
 * `user_sessions` is device-local by design (a session id means something only on the device that
 * holds it), but the backup table list does not mark it as such, so a replace deleted the rows and
 * inserted the file's. That ended the current session, and it would also have let session rows
 * from another install, token hashes included, authenticate here. This wrapper keeps this
 * device's session rows exactly as they were and drops any that came in with the file.
 */
import { getRawDb, restoreAll } from '@learning-hub/db'

type Row = Record<string, unknown>

export function restoreKeepingSessions(payload: unknown): ReturnType<typeof restoreAll> {
  const raw = getRawDb()
  const kept = raw.prepare('SELECT * FROM "user_sessions"').all() as Row[]
  const result = restoreAll(payload)
  raw.transaction(() => {
    raw.prepare('DELETE FROM "user_sessions"').run()
    const cols = (raw.pragma('table_info("user_sessions")') as { name: string }[]).map((c) => c.name)
    const insert = raw.prepare(
      `INSERT INTO "user_sessions" (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
    )
    for (const row of kept) insert.run(...cols.map((c) => row[c] ?? null))
  })()
  return result
}
