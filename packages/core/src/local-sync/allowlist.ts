/**
 * The synced-table allowlist for local sync (spec 26-local-sync LSYN-034).
 *
 * LSYN-034 says what must never move between devices and, in rule 3, that anything outside the
 * synced table allowlist is rejected at the chunk protocol level as defense in depth. The backup
 * and cloud-sync paths already keep device-local rows home (`DEVICE_LOCAL_TABLES` in
 * `packages/db/src/backup.ts` empties them on export, `SKIP_TABLES` in `packages/db/src/sync.ts`
 * skips them on merge). This module is the third gate, on the LAN path: the change set a peer
 * offers is checked against an explicit allowlist before any executor sees it, so a crafted chunk
 * naming `trusted_peers` or `online_identity` is refused and logged rather than trusted to the
 * merge engine's own filters.
 *
 * The allowlist is code, not configuration (rule 4). The table names themselves come from the
 * database package at the binding site, because the core package cannot enumerate the schema; the
 * deny side is fixed here and wins over the allow side, so a table that is both synced and
 * device-local is still refused (rule 1 over rule 3).
 *
 * Two properties this module deliberately keeps:
 * - A rejection names tables, never row values (the log line and the failure message are the same
 *   string), so a refusal cannot leak the content it refused.
 * - The check is pure and allocation-free beyond one array, so it can run before any payload is
 *   buffered (LSYN-069 rule 3 ordering).
 */

/**
 * Tables the LAN merge must never move, whatever else says they are synced (LSYN-034 rule 1).
 * Kept here as well as in the backup package: this list is the one the LAN path enforces, so a
 * binding mistake upstream cannot open a trust table.
 *
 * `sync_tombstones` is deliberately NOT here: tombstones are data, and a device that was offline
 * for months learns a delete by receiving them (LSYN-031 rule 2). `SKIP_TABLES` in the sync
 * engine is likewise not mirrored here; those tables are that engine's business, and the gate is
 * about device-local data, not a second copy of the skip list.
 */
export const LAN_DEVICE_LOCAL_TABLES: ReadonlySet<string> = new Set([
  // Device identity keys and session material.
  'online_identity',
  'vault_key_records',
  'vault_security_settings',
  'vault_shred_log',
  'install_secrets',
  'api_keys',
  // Trust decisions: who this device paired with is this device's business (DISC-031).
  'trusted_peers',
  'paired_devices',
  'discovered_peers',
  'peer_identity',
  // Publish-to-web tokens and the reports they carry are this device's own.
  'published_pages',
  'published_page_tokens',
  'page_reports',
  // Per-device sync state. A LAN merge must never fork the cloud cursor (LSYN-034 rule 2).
  'sync_configs',
  // Per-device settings and the local bridge.
  'focus_bridge',
  'push_subscriptions',
])
/** One refusal, as the caller logs and reports it. */
export interface AllowlistRefusal {
  ok: false
  /** Offending table names, sorted and de-duplicated. Never row values. */
  rejected: string[]
  /** The log line and the failure message: `local-sync: rejected tables: a, b`. */
  message: string
}

export type AllowlistVerdict = { ok: true } | AllowlistRefusal

export interface SyncTableAllowlist {
  /** True when the table may travel over a LAN session. */
  allows(table: string): boolean
  /** Checks table names alone, ignoring whether they carry rows. */
  checkTables(names: readonly string[]): AllowlistVerdict
  /** Checks a whole change set: only tables that carry rows can be refused. */
  checkChangeSet(changeSet: unknown): AllowlistVerdict
}

/**
 * The change-set shape the check reads: `{ tables: { name: rows } }` (see `backupAll`).
 *
 * A table entry may be an empty array. `backupAll` writes device-local tables that way on purpose
 * (the row never leaves the device, the placeholder keeps the table's shape), so an empty entry
 * moves nothing and is not a refusal. A non-empty entry for a table that is not on the allowlist
 * is the thing LSYN-034 rule 1 forbids.
 */
function tableEntriesOf(changeSet: unknown): { name: string; carriesRows: boolean }[] {
  if (changeSet === null || typeof changeSet !== 'object') return []
  const tables = (changeSet as { tables?: unknown }).tables
  if (tables === null || typeof tables !== 'object') return []
  return Object.entries(tables as Record<string, unknown>).map(([name, rows]) => ({
    name,
    carriesRows: Array.isArray(rows) ? rows.length > 0 : rows !== undefined && rows !== null,
  }))
}

/**
 * Builds the checker. `syncedTables` is the database package's own list of tables it is willing
 * to merge; the deny side above is applied on top of it.
 */
export function createSyncTableAllowlist(input: {
  syncedTables: Iterable<string>
  deviceLocalTables?: Iterable<string>
}): SyncTableAllowlist {
  const synced = new Set(input.syncedTables)
  const deviceLocal = new Set(input.deviceLocalTables ?? [])
  const allows = (table: string): boolean =>
    synced.has(table) && !LAN_DEVICE_LOCAL_TABLES.has(table) && !deviceLocal.has(table)
  return {
    allows,
    checkTables(names) {
      const rejected = [...new Set(names.filter((name) => !allows(name)))].sort()
      if (rejected.length === 0) return { ok: true }
      return {
        ok: false,
        rejected,
        message: `local-sync: rejected tables: ${rejected.join(', ')}`,
      }
    },
    checkChangeSet(changeSet) {
      const carrying = tableEntriesOf(changeSet)
        .filter((entry) => entry.carriesRows && !allows(entry.name))
        .map((entry) => entry.name)
      const rejected = [...new Set(carrying)].sort()
      if (rejected.length === 0) return { ok: true }
      return {
        ok: false,
        rejected,
        message: `local-sync: rejected tables: ${rejected.join(', ')}`,
      }
    },
  }
}

/**
 * Checks a change set's table names against the allowlist. Returns the refusal instead of
 * throwing so the session can classify it as a transfer-stage failure and keep the connection
 * for a retry with a good set (LSYN-006 rules 1 and 2).
 */
export function checkChangeSetTables(
  changeSet: unknown,
  allowlist: SyncTableAllowlist,
): AllowlistVerdict {
  return allowlist.checkChangeSet(changeSet)
}
