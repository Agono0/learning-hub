/**
 * Learning HUB — whole-database backup/restore.
 *
 * `backupAll` dumps EVERY schema table into a plain-JSON envelope
 * `{ version, exportedAt, tables: { <name>: rows[] } }`. Rows are the raw
 * SQLite rows (DB column names, booleans as 0/1, JSON columns as their stored
 * TEXT) — the exact bytes that round-trip back through `restoreAll`.
 *
 * `restoreAll` validates the envelope with zod, then truncates and reinserts
 * everything inside ONE transaction (`PRAGMA defer_foreign_keys` keeps FK
 * checks until commit). Rows are inserted with their explicit ids, so
 * append-only event tables (revlog, xp_events, elo_events) keep their ids.
 *
 * Driver-agnostic: consumes the structural RawSqliteHandle, so it works over
 * better-sqlite3 AND the sqlite-wasm shim. A handle argument lets tests target
 * a throwaway connection; the default is the active app DB.
 *
 * A backup carries no credentials. `DEVICE_LOCAL_TABLES` below is the one classification that
 * decides what a backup may not carry and what a restore may not replace, and it includes this
 * device's session, API key and install-secret rows, so an envelope is safe to download, share or
 * upload. `restoreAll` reports what it emptied and what it skipped for that reason in its result.
 */
import { getTableName, is, Table } from 'drizzle-orm'
import { z } from 'zod'
import * as schema from './schema'
import { ValidationError } from './review-service'
import { getRawDb, type RawSqliteHandle } from './client'
import { computeBackupChecksum, verifyBackupChecksum, type BackupChecksum } from './backup-checksum'

/** Current backup envelope version (bumped on breaking envelope changes). */
export const BACKUP_VERSION = 1

/** Whole-database backup envelope. */
export interface BackupFile {
  version: number
  exportedAt: string
  tables: Record<string, Record<string, unknown>[]>
  /** Per-table sha256 digests (HIS-055). Absent on files from older builds. */
  checksum?: BackupChecksum
}

/** zod schema for a backup envelope (`restoreAll` boundary validation). */
export const backupFileSchema = z.object({
  // Only envelope versions this build understands: a future (or zero/negative)
  // version may carry semantics a destructive whole-DB restore would misread.
  version: z
    .number()
    .int()
    .min(1, 'unsupported backup version')
    .max(BACKUP_VERSION, 'unsupported backup version (newer than this app)'),
  exportedAt: z.string(),
  tables: z.record(
    z.string(),
    z.array(z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))),
  ),
  checksum: z
    .object({ algorithm: z.literal('sha256'), tables: z.record(z.string(), z.string()) })
    .optional(),
})

/** Device-local tables are exported empty and ignored on import, so they are not checked. */
function verifyIncoming(
  tables: Record<string, Record<string, unknown>[]>,
  checksum: BackupChecksum | undefined,
) {
  const checked = Object.fromEntries(
    Object.entries(tables).filter(([name]) => !DEVICE_LOCAL_TABLES.has(name)),
  )
  return verifyBackupChecksum(checked, checksum)
}

/**
 * Refuse an envelope whose rows no longer match their stamped digests. A file with no checksum
 * (older build) passes. Names the damaged tables only, never row values.
 */
export function assertBackupChecksum(parsed: z.infer<typeof backupFileSchema>): void {
  const v = verifyIncoming(parsed.tables, parsed.checksum)
  if (v.status === 'mismatch') {
    throw new ValidationError(
      `backup failed its integrity check (damaged or edited table(s): ${v.mismatched.slice(0, 10).join(', ')}); nothing was changed`,
    )
  }
}

/**
 * Device-local tables: they hold this device's credentials or private key and
 * never leave it. Exported as empty, never deleted or overwritten by a restore.
 * `online_identity` holds the ECDSA private key (`priv_key`) and the matching
 * `pub_key`/mode, so the whole row stays together on one device.
 * `push_subscriptions` are this browser's Web Push endpoints and their auth keys:
 * exporting them leaks the credentials, and restoring a foreign row would send
 * this user's reminders to an endpoint someone else chose.
 */
export const DEVICE_LOCAL_TABLES: ReadonlySet<string> = new Set([
  'sync_configs',
  'focus_bridge',
  'online_identity',
  'push_subscriptions',
  // Wrapped vault keys, security state and the shred log never leave the device (ENC-051, ENC-058).
  'vault_key_records',
  'vault_security_settings',
  'vault_shred_log',
  // The at-rest conversion log (migration 685): a record of this device's rewrites, device-local
  // like the shred log.
  'vault_at_rest_log',
  // Pairs, discovery and publish-to-web tokens: trust decisions, opaque key_refs and share tokens
  // for THIS device. A backup must not carry them and a restore must not overwrite them.
  'trusted_peers',
  'paired_devices',
  'discovered_peers',
  'peer_identity',
  // Session records describe this device's own exchanges; another device keeps its own.
  'sync_sessions',
  // The history-event stream is this device's own log of what changed on it.
  'sync_events',
  // A listener's cursor is its place in that stream on THIS device; carrying it to another device
  // would make that device skip events it never saw (LSYN-030).
  'sync_listener_cursors',
  // Conflicts this device saw in a merge are its own account; a peer keeps its own (LSYN-033).
  'sync_conflicts',
  'published_pages',
  'published_page_tokens',
  'page_reports',
  // Reminder catch-up dismissals (RMD-005): a read marker for the device that showed the group, like the sync skip list.
  'reminder_catchup_acks',
  // Credentials and the identity this device acts with. These were excluded only by a delete-list
  // in the cloud-sync caller, which meant every other reader of a backup envelope (a downloaded
  // file, a share, a restore-merge) carried session token hashes, API key hashes, pairing code
  // hashes and the install_secrets values. A rule enforced by one caller is not a rule: the
  // classification lives here, where backupAll and restoreAll both read it.
  'user_sessions',
  'owner_identity',
  'owner_pairings',
  'owner_pairing_failures',
  'api_keys',
  'install_secrets',
])

/**
 * AI endpoint settings decide WHERE the device's API key and custom headers are
 * sent, now or after the user later enters a key. A backup or sync snapshot is
 * untrusted input, so none of these come from it: the key, headers, provider,
 * model and base URL are all device-local. An existing local row keeps its
 * values; a device with no row gets the defaults (no provider, no base URL).
 */
export const AI_ENDPOINT_COLUMNS = ['ai_provider', 'ai_model', 'ai_base_url'] as const

export interface LocalAiSettings {
  ai_provider: string | null
  ai_model: string | null
  ai_base_url: string | null
  ai_api_key: string | null
  ai_headers: string | null
}

const AI_DEFAULTS: LocalAiSettings = {
  ai_provider: 'none',
  ai_model: null,
  ai_base_url: null,
  ai_api_key: null,
  ai_headers: null,
}

/** Whether the local row holds a credential. Kept for callers that report on it. */
export function holdsAiSecret(local: Pick<LocalAiSettings, 'ai_api_key' | 'ai_headers'>): boolean {
  return Boolean(local.ai_api_key) || Boolean(local.ai_headers)
}

/** Columns to write over an incoming `user_settings` row: always the local AI values or defaults. */
export function aiSettingsOverlay(local: LocalAiSettings | undefined): Record<string, unknown> {
  const source = local ?? AI_DEFAULTS
  return {
    ai_provider: source.ai_provider ?? 'none',
    ai_model: source.ai_model,
    ai_base_url: source.ai_base_url,
    ai_api_key: source.ai_api_key,
    ai_headers: source.ai_headers,
  }
}

/** Tables defined by the drizzle schema — the restore whitelist. */
export const KNOWN_TABLES: ReadonlySet<string> = new Set(
  Object.values(schema)
    .filter((value) => is(value, Table))
    .map((value) => getTableName(value as Table)),
)

/**
 * Tables the database creates at runtime, outside the drizzle schema, that are deliberately
 * outside every backup.
 *
 * `client.ts` recreates `schema_ensure_stamp` on demand (SCHEMA_STAMP_TABLE), so backing it up
 * gains nothing, and restoring a stamp from an old file could assert a schema version the
 * database has moved past.
 *
 * This list is a classification, not a note about what happens to be missing. Any table that
 * is present in the database and absent from a backup has to be named here, or `backupAll`
 * refuses to run: a runtime table that nobody classified could be user data, and it would
 * otherwise sit silently outside every backup. Naming a table the drizzle schema defines is
 * rejected for the opposite reason.
 */
export const BACKUP_EXCLUDED_TABLES: readonly string[] = [
  'schema_ensure_stamp',
  // The migration runner's own record: one row per migration that ran a bounded backfill check,
  // with the compared and mismatched counts, the verdict and the instant. It is bookkeeping about
  // this install's migrations, not user data, and it is created by raw SQL in
  // `packages/core/src/integrity/backfill-run.ts` rather than by the drizzle schema.
  'migration_verifications',
]

const BACKUP_EXCLUDED: ReadonlySet<string> = new Set(BACKUP_EXCLUDED_TABLES)

/** Every physical table in the database (excludes SQLite internals, FTS shadows and views). */
function physicalTables(database: RawSqliteHandle): string[] {
  return (
    database
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'fts_%'",
      )
      .all() as { name: string }[]
  ).map((r) => r.name)
}

/**
 * Refuse a backup that would silently leave a table out. The only tables allowed to be absent
 * from the envelope are the ones BACKUP_EXCLUDED_TABLES names.
 */
function assertNothingUnclassified(database: RawSqliteHandle): void {
  const backedUp = new Set(presentTables(database))
  const unclassified = physicalTables(database).filter(
    (name) => !backedUp.has(name) && !BACKUP_EXCLUDED.has(name),
  )
  if (unclassified.length > 0) {
    throw new ValidationError(
      `backup refused: table(s) in the database that no backup covers and nothing classifies: ${unclassified.join(', ')}. Add each to BACKUP_EXCLUDED_TABLES if it is bookkeeping, or to the drizzle schema if it holds user data`,
    )
  }
}

/** All schema tables physically present in the database (excludes sqlite_% and views). */
export function presentTables(database: RawSqliteHandle): string[] {
  return (
    database
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
      .all() as { name: string }[]
  )
    .map((r) => r.name)
    .filter((name) => KNOWN_TABLES.has(name))
}

/** FK dependencies (child → parent table names) among schema tables. */
export function foreignKeyParents(
  database: RawSqliteHandle,
  tables: string[],
): Map<string, Set<string>> {
  const parents = new Map<string, Set<string>>()
  for (const table of tables) {
    const fks = database.pragma(`foreign_key_list("${table}")`) as { table: string }[]
    const deps = new Set<string>()
    for (const fk of fks) {
      if (KNOWN_TABLES.has(fk.table) && fk.table !== table) deps.add(fk.table)
    }
    parents.set(table, deps)
  }
  return parents
}

/** Topological order (parents before children); ties keep alphabetical order. */
export function topologicalOrder(database: RawSqliteHandle, tables: string[]): string[] {
  const parents = foreignKeyParents(database, tables)
  const ordered: string[] = []
  const done = new Set<string>()
  const tableSet = new Set(tables)
  let pending = [...tables].sort()
  while (pending.length > 0) {
    const ready = pending.filter((t) =>
      [...parents.get(t)!].every((p) => done.has(p) || !tableSet.has(p)),
    )
    if (ready.length === 0) {
      // FK cycle — emit the rest alphabetically; defer_foreign_keys covers ordering.
      ordered.push(...pending)
      break
    }
    ordered.push(...ready)
    for (const t of ready) done.add(t)
    pending = pending.filter((t) => !done.has(t))
  }
  return ordered
}

/**
 * Dump every schema table into a backup envelope. Pass a connection to back up
 * a non-default database (tests); defaults to the app database.
 */
export function backupAll(
  database: RawSqliteHandle = getRawDb(),
  options: { includePrivate?: boolean } = {},
): BackupFile {
  const out: BackupFile = {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    tables: {},
  }
  assertNothingUnclassified(database)
  for (const name of topologicalOrder(database, presentTables(database))) {
    if (DEVICE_LOCAL_TABLES.has(name)) {
      // Device-local credentials and keys NEVER leave the device in backups or cloud sync
      out.tables[name] = []
      continue
    }
    const rows = database.prepare(`SELECT * FROM "${name}"`).all() as Record<string, unknown>[]
    if (name === 'user_settings') {
      // Strip device-local AI API keys and custom auth headers from exported envelopes
      out.tables[name] = rows.map((r) => ({
        ...r,
        ai_api_key: null,
        ai_headers: null,
      }))
    } else if (name === 'quick_captures' && options.includePrivate !== true) {
      // CAP-27: a clip made in a private window stays on this device. Backups, cloud sync and
      // nearby sharing leave it out; only a same-device safety copy asks for it.
      out.tables[name] = rows.filter((r) => Number(r['private_context']) !== 1)
    } else {
      out.tables[name] = rows
    }
  }
  out.checksum = computeBackupChecksum(out.tables)
  return out
}

/** Count-only structural inspection. This does not simulate either restore mode. */
export interface BackupInspection {
  version: number
  exportedAt: string
  incomingRows: number
  tables: {
    name: string
    incomingRows: number
    localRows: number
    included: boolean
    presentLocally: boolean
    protected: boolean
  }[]
  omittedLocalTables: string[]
  unavailableTables: string[]
  /** Integrity check of the incoming rows against the file's digests (HIS-055). */
  integrity: { status: 'verified' | 'mismatch' | 'absent'; checked: number; mismatched: string[] }
}

export function inspectBackup(
  data: unknown,
  database: RawSqliteHandle = getRawDb(),
): BackupInspection {
  const parsed = backupFileSchema.safeParse(data)
  // Do not echo untrusted row values or arbitrary property names in inspection errors.
  if (!parsed.success) {
    throw new ValidationError('Invalid backup envelope or unsupported backup version')
  }
  const incoming = parsed.data.tables
  if (Object.keys(incoming).some((name) => !KNOWN_TABLES.has(name))) {
    throw new ValidationError('Backup contains unknown tables')
  }
  const present = new Set(presentTables(database))
  const names = [...new Set([...present, ...Object.keys(incoming)])].sort()
  const tables = names.map((name) => ({
    name,
    incomingRows: incoming[name]?.length ?? 0,
    localRows: present.has(name)
      ? (database.prepare(`SELECT count(*) AS n FROM "${name}"`).get() as { n: number }).n
      : 0,
    included: Object.hasOwn(incoming, name),
    presentLocally: present.has(name),
    protected: DEVICE_LOCAL_TABLES.has(name),
  }))
  return {
    version: parsed.data.version,
    // Export timestamps are untrusted metadata, not proof of freshness or origin.
    exportedAt: parsed.data.exportedAt.slice(0, 120),
    incomingRows: tables.reduce((sum, table) => sum + table.incomingRows, 0),
    tables,
    omittedLocalTables: tables
      .filter((table) => table.presentLocally && !table.included && !table.protected)
      .map((table) => table.name),
    unavailableTables: tables
      .filter((table) => !table.presentLocally && table.incomingRows > 0)
      .map((table) => table.name),
    integrity: verifyIncoming(incoming, parsed.data.checksum),
  }
}

/** Restore result: how many tables and rows were reinserted. */
export interface RestoreResult {
  tables: number
  rows: number
  /**
   * Tables this restore deleted every row from and put nothing back into, sorted.
   *
   * A whole-database restore empties a table the file does not carry. That is the documented
   * behaviour, and until now the result could not say it had happened: a caller showed a row count
   * and reported success. A backup taken before a table existed therefore dropped that table's
   * rows and looked like a clean restore.
   */
  emptied: readonly string[]
  /**
   * Tables skipped because they are device-local, sorted: this device's credentials, pairing and
   * session state, which a file may not replace. Named so a caller can say what a restore did not
   * touch instead of leaving the person to assume it replaced everything.
   */
  skippedDeviceLocal: readonly string[]
}

/**
 * Validate a backup envelope and restore it: every schema table is truncated
 * and the backup rows reinserted with their explicit ids, all inside ONE
 * transaction (commit fails and rolls back if the restored data violates FKs).
 * Tables missing from the backup are simply emptied — this is a whole-DB restore.
 */
export function restoreAll(data: unknown, database: RawSqliteHandle = getRawDb()): RestoreResult {
  const parsed = backupFileSchema.safeParse(data)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const path = issue ? issue.path.map(String).join('.') : '?'
    throw new ValidationError(
      `invalid backup file at "${path}": ${issue?.message ?? 'unexpected shape'}`,
    )
  }
  assertBackupChecksum(parsed.data)
  const backupTables = parsed.data.tables
  const unknownTables = Object.keys(backupTables).filter((name) => !KNOWN_TABLES.has(name))
  if (unknownTables.length > 0) {
    throw new ValidationError(`backup contains unknown table(s): ${unknownTables.join(', ')}`)
  }

  const present = presentTables(database)
  const presentSet = new Set(present)
  const missingTables = Object.keys(backupTables).filter(
    (name) => backupTables[name]!.length > 0 && !presentSet.has(name),
  )
  if (missingTables.length > 0) {
    throw new ValidationError(
      `backup has rows for table(s) missing from the database schema (run db:push): ${missingTables.join(', ')}`,
    )
  }

  // FK check is deferred to commit, so no intermediate state can fail; the
  // topological order (children truncated first, parents inserted first) keeps
  // the transaction readable and handles FK graphs without deferral support.
  const order = topologicalOrder(database, present)

  const restore = database.transaction(() => {
    database.pragma('defer_foreign_keys = ON')

    // Preserve device-local credentials across destructive restores
    const savedSyncConfigs = presentSet.has('sync_configs')
      ? (database.prepare('SELECT * FROM "sync_configs"').all() as Record<string, unknown>[])
      : []
    const savedLocalSecrets = presentSet.has('user_settings')
      ? (database
          .prepare(
            'SELECT id, ai_provider, ai_model, ai_base_url, ai_api_key, ai_headers FROM "user_settings"',
          )
          .all() as (LocalAiSettings & { id: string })[])
      : []

    for (const table of [...order].reverse()) {
      if (DEVICE_LOCAL_TABLES.has(table)) continue
      database.prepare(`DELETE FROM "${table}"`).run()
    }

    let rowCount = 0
    for (const [table, rows] of Object.entries(backupTables)) {
      // Device-local rows in a backup (an older one may carry the private key, or another
      // device's pairing token) are never imported.
      if (DEVICE_LOCAL_TABLES.has(table) || rows.length === 0) continue
      const columns = (database.pragma(`table_info("${table}")`) as { name: string }[]).map(
        (c) => c.name,
      )
      const columnSet = new Set(columns)
      const insert = database.prepare(
        `INSERT INTO "${table}" (${columns.map((c) => `"${c}"`).join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
      )
      for (const row of rows) {
        const extraKey = Object.keys(row).find((k) => !columnSet.has(k))
        if (extraKey !== undefined) {
          throw new ValidationError(`backup row for "${table}" has unknown column "${extraKey}"`)
        }
        insert.run(...columns.map((c) => normalizeBackupValue(row[c] as never)))
        rowCount++
      }
    }

    // The AI key/headers never come from a backup, and a local key pins the endpoint it is sent to.
    if (presentSet.has('user_settings')) {
      const restored = database.prepare('SELECT id FROM "user_settings"').all() as { id: string }[]
      const localById = new Map(savedLocalSecrets.map((row) => [row.id, row]))
      for (const { id } of restored) {
        const overlay = aiSettingsOverlay(localById.get(id) ?? savedLocalSecrets[0])
        const cols = Object.keys(overlay)
        database
          .prepare(
            `UPDATE "user_settings" SET ${cols.map((c) => `"${c}" = ?`).join(', ')} WHERE id = ?`,
          )
          .run(...cols.map((c) => overlay[c] as string | null), id)
      }
    }
    void savedSyncConfigs

    // What this restore removed and did not put back, and what it deliberately left alone. Both
    // lists are computed here rather than by a caller: only this function knows which tables it
    // emptied, and a caller that re-derived the answer would be a second copy of the rule.
    const emptied = present
      .filter((table) => !DEVICE_LOCAL_TABLES.has(table))
      .filter((table) => (backupTables[table]?.length ?? 0) === 0)
      .sort()
    const skippedDeviceLocal = present.filter((table) => DEVICE_LOCAL_TABLES.has(table)).sort()

    return {
      tables: Object.keys(backupTables).length,
      rows: rowCount,
      emptied,
      skippedDeviceLocal,
    }
  }).immediate

  return restore()
}

/** Coerce a validated backup value into something better-sqlite3 can bind. */
export function normalizeBackupValue(
  value: string | number | boolean | null | undefined,
): string | number | null {
  if (value === undefined || value === null) return null
  if (typeof value === 'boolean') return value ? 1 : 0 // SQLite has no boolean type
  return value
}
