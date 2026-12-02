/**
 * The device-local sync status record and diagnostics report (migration 217; HIS-033 status
 * fields, HIS-049 diagnostics): recording around a sync run, error classification and history,
 * the computed pending count, and the no-content shape rule.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import type { RawSqliteHandle } from '../src/index'
import { backupAll } from '../src/backup'
import { mergeBackup } from '../src/sync'
import { saveSyncConfig } from '../src/repos/sync-meta'
import {
  classifySyncError,
  computePendingChanges,
  getSyncDiagnostics,
  getSyncStatus,
  recordSyncAttempt,
  recordSyncFailure,
  recordSyncSuccess,
  SYNC_ERROR_KEEP,
} from '../src/sync-status'
import { listMergeReports, mergeBackupLogged } from '../src/sync-report'

function createDb() {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  return { sqlite, raw }
}

function seedSettings(raw: RawSqliteHandle, sessionMinutes: number, updatedAt: string) {
  raw.prepare(`DELETE FROM "user_settings"`).run()
  raw
    .prepare(
      `INSERT INTO "user_settings" ("id","session_minutes","updated_at") VALUES ('default',?,?)`,
    )
    .run(sessionMinutes, updatedAt)
}

describe('classifySyncError', () => {
  it.each([
    [
      'Select a Cloud Sync provider (Dropbox, GitHub, Google Drive, or WebDAV) first',
      'no_provider',
    ],
    ['End-to-end encryption is enabled — provide your encryption passphrase', 'passphrase'],
    ['Decryption failed: wrong passphrase', 'decryption_failed'],
    ['Remote sync file is not valid JSON', 'invalid_snapshot'],
    ['backup failed its integrity check (damaged or edited table(s): cards)', 'integrity_failed'],
    ['Dropbox returned 401 unauthorized', 'auth_failed'],
    ['GitHub returned 429 rate limited', 'rate_limited'],
    ['backup contains unknown table(s): secrets', 'config'],
    ['fetch failed: ENOTFOUND example.com', 'network'],
    ['request timed out after 4000ms', 'network'],
    ['WebDAV returned 503 service unavailable', 'provider_error'],
    ['something entirely unexpected', 'unknown'],
  ])('classifies %s as %s', (message, code) => {
    expect(classifySyncError(message)).toBe(code)
  })
})

describe('sync status record', () => {
  it('starts as never synced', () => {
    const { raw, sqlite } = createDb()
    const s = getSyncStatus(raw)
    expect(s.state).toBe('never')
    expect(s.lastSuccessAt).toBeNull()
    expect(s.lastError).toBeNull()
    expect(s.recentErrors).toEqual([])
    sqlite.close()
  })

  it('a failure records the classified error and keeps it standing until a success', () => {
    const { raw, sqlite } = createDb()
    recordSyncAttempt('sync', new Date('2026-03-01T10:00:00.000Z'), raw)
    recordSyncFailure(
      {
        action: 'sync',
        error: new Error('fetch failed: ENOTFOUND example.com'),
        at: new Date('2026-03-01T10:00:05.000Z'),
      },
      raw,
    )
    let s = getSyncStatus(raw)
    expect(s.state).toBe('error')
    expect(s.lastAttemptAction).toBe('sync')
    expect(s.lastError).toEqual({
      at: '2026-03-01T10:00:05.000Z',
      code: 'network',
      message: 'fetch failed: ENOTFOUND example.com',
    })
    expect(s.recentErrors).toHaveLength(1)

    recordSyncSuccess(
      {
        action: 'sync',
        provider: 'dropbox',
        encryptionEnabled: true,
        keyVersion: 1,
        at: new Date('2026-03-01T10:05:00.000Z'),
      },
      raw,
    )
    s = getSyncStatus(raw)
    expect(s.state).toBe('success')
    expect(s.lastError).toBeNull()
    expect(s.lastSuccessAt).toBe('2026-03-01T10:05:00.000Z')
    expect(s.provider).toBe('dropbox')
    expect(s.encryptionEnabled).toBe(true)
    expect(s.keyVersion).toBe(1)
    // The cleared error survives in the history.
    expect(s.recentErrors).toHaveLength(1)
    sqlite.close()
  })

  it('an error after a success keeps the success time visible (HIS-033 rule 4)', () => {
    const { raw, sqlite } = createDb()
    recordSyncSuccess(
      {
        action: 'pull',
        provider: 'gdrive',
        encryptionEnabled: false,
        keyVersion: null,
        at: new Date('2026-03-01T10:00:00.000Z'),
      },
      raw,
    )
    recordSyncFailure(
      {
        action: 'pull',
        error: new Error('GitHub returned 401 unauthorized'),
        at: new Date('2026-03-02T10:00:00.000Z'),
      },
      raw,
    )
    const s = getSyncStatus(raw)
    expect(s.state).toBe('error')
    expect(s.lastSuccessAt).toBe('2026-03-01T10:00:00.000Z')
    expect(s.lastError?.code).toBe('auth_failed')
    sqlite.close()
  })

  it('keeps only the newest SYNC_ERROR_KEEP errors, newest first, messages truncated', () => {
    const { raw, sqlite } = createDb()
    for (let i = 0; i < SYNC_ERROR_KEEP + 4; i++) {
      recordSyncFailure(
        {
          action: 'sync',
          error: new Error(`failure number ${i}`),
          at: new Date(Date.UTC(2026, 2, 1, 10, i)),
        },
        raw,
      )
    }
    recordSyncFailure({ action: 'sync', error: new Error('x'.repeat(500)) }, raw)
    const s = getSyncStatus(raw)
    expect(s.recentErrors).toHaveLength(SYNC_ERROR_KEEP)
    expect(s.recentErrors[0]!.message).toBe('x'.repeat(300))
    expect(s.recentErrors[1]!.message).toBe(`failure number ${SYNC_ERROR_KEEP + 3}`)
    expect(s.recentErrors.at(-1)!.message).toBe('failure number 5')
    sqlite.close()
  })
})

describe('computePendingChanges (HIS-033 rule 2)', () => {
  it('is null when the device has never synced', () => {
    const { raw, sqlite } = createDb()
    expect(computePendingChanges(raw)).toBeNull()
    sqlite.close()
  })

  it('counts rows changed since the last sync, tombstones, and never the status row itself', () => {
    const { raw, sqlite } = createDb()
    saveSyncConfig({ provider: 'dropbox', lastSyncedAt: '2026-01-01T00:00:00.000Z' }, raw)
    // Default rows seeded at first run are stamped now; they are the honest baseline.
    const baseline = computePendingChanges(raw)!
    seedSettings(raw, 25, '2026-02-01T00:00:00.000Z')
    raw
      .prepare(
        `INSERT INTO "sync_tombstones" (table_name, record_key, deleted_at) VALUES ('quotes', 'q1', '2026-02-02T00:00:00.000Z')`,
      )
      .run()
    expect(computePendingChanges(raw)).toBe(baseline + 2)
    // Status writes happen on every sync attempt; they must not count as pending.
    recordSyncAttempt('sync', new Date('2026-02-03T00:00:00.000Z'), raw)
    expect(computePendingChanges(raw)).toBe(baseline + 2)
    sqlite.close()
  })

  it('ignores rows at or before the last sync time', () => {
    const { raw, sqlite } = createDb()
    saveSyncConfig({ provider: 'dropbox', lastSyncedAt: '2026-03-01T00:00:00.000Z' }, raw)
    const baseline = computePendingChanges(raw)
    seedSettings(raw, 25, '2026-01-01T00:00:00.000Z')
    expect(computePendingChanges(raw)).toBe(baseline)
    sqlite.close()
  })
})

describe('per-table merge breakdown (HIS-049 rule 1)', () => {
  it('attributes inserts, updates, conflicts and tombstones to their table', async () => {
    const a = createDb()
    const b = createDb()
    seedSettings(a.raw, 11, '2026-01-01T00:00:00.000Z')
    seedSettings(b.raw, 37, '2026-02-01T00:00:00.000Z')
    b.raw
      .prepare(
        `INSERT INTO "quotes" ("text","author","created_at") VALUES ('Stay curious','Anon','2026-02-01T00:00:00.000Z')`,
      )
      .run()
    const result = await mergeBackup(backupAll(b.raw), a.raw)
    expect(result.inserted).toBeGreaterThanOrEqual(1)
    const byTable = new Map(result.tables.map((t) => [t.table, t]))
    const quotes = byTable.get('quotes')
    expect(quotes).toMatchObject({ inserted: 1, updated: 0, tombstoned: 0, conflicts: 0 })
    const settings = byTable.get('user_settings')
    expect(settings).toMatchObject({ inserted: 0, updated: 1, conflicts: 1 })
    for (const s of result.tables) expect(s.durationMs).toBeGreaterThanOrEqual(0)
    // Aggregate counters still equal the sum of the per-table rows.
    expect(result.inserted).toBe(result.tables.reduce((n, t) => n + t.inserted, 0))
    expect(result.updated).toBe(result.tables.reduce((n, t) => n + t.updated, 0))
    expect(result.tombstoned).toBe(result.tables.reduce((n, t) => n + t.tombstoned, 0))
    a.sqlite.close()
    b.sqlite.close()
  })

  it('is stored on the merge report row and read back with it', async () => {
    const a = createDb()
    const b = createDb()
    seedSettings(b.raw, 37, '2026-02-01T00:00:00.000Z')
    await mergeBackupLogged(backupAll(b.raw), 'cloud-pull', a.raw)
    const [row] = listMergeReports(1, a.raw)
    expect(row!.details).not.toBeNull()
    const settings = row!.details!.find((t) => t.table === 'user_settings')
    expect(settings).toMatchObject({ inserted: 1, updated: 0 })
    a.sqlite.close()
    b.sqlite.close()
  })

  it('a merge with no differing content records no conflicts per table', async () => {
    const a = createDb()
    seedSettings(a.raw, 11, '2026-01-01T00:00:00.000Z')
    const result = await mergeBackup(backupAll(a.raw), a.raw)
    expect(result.tables.every((t) => t.conflicts === 0)).toBe(true)
    a.sqlite.close()
  })
})

describe('getSyncDiagnostics (HIS-049)', () => {
  it('has the pinned shape: status, errors, counts and revisions, no content fields', () => {
    const { raw, sqlite } = createDb()
    saveSyncConfig(
      {
        provider: 'dropbox',
        encryptionEnabled: true,
        lastSyncedAt: '2026-03-01T00:00:00.000Z',
        lastSyncRevision: 'rev-abc-123',
      },
      raw,
    )
    seedSettings(raw, 25, '2026-03-02T00:00:00.000Z')
    recordSyncSuccess(
      {
        action: 'sync',
        provider: 'dropbox',
        encryptionEnabled: true,
        keyVersion: 1,
        pushStats: { payloadBytes: 2048, tables: { cards: 10, decks: 2 } },
        at: new Date('2026-03-02T00:00:00.000Z'),
      },
      raw,
    )
    recordSyncFailure(
      {
        action: 'sync',
        error: new Error('fetch failed'),
        at: new Date('2026-03-03T00:00:00.000Z'),
      },
      raw,
    )
    const d = getSyncDiagnostics(raw)
    expect(Object.keys(d).sort()).toEqual(
      [
        'generatedAt',
        'provider',
        'encryptionEnabled',
        'keyVersion',
        'revision',
        'lastSyncedAt',
        'status',
        'pendingChanges',
        'lastPush',
        'lastMerge',
        'mergeTotals',
        'recentConflicts',
      ].sort(),
    )
    expect(Object.keys(d.status).sort()).toEqual(
      [
        'state',
        'lastAttemptAt',
        'lastAttemptAction',
        'lastSuccessAt',
        'lastError',
        'keyVersion',
        'encryptionEnabled',
        'provider',
        'recentErrors',
      ].sort(),
    )
    expect(d.provider).toBe('dropbox')
    expect(d.encryptionEnabled).toBe(true)
    expect(d.keyVersion).toBe(1)
    expect(d.revision).toBe('rev-abc-123')
    expect(d.pendingChanges).toBe(computePendingChanges(raw))
    expect(d.pendingChanges).toBeGreaterThanOrEqual(1)
    expect(d.lastPush).toEqual({
      at: '2026-03-02T00:00:00.000Z',
      payloadBytes: 2048,
      tables: { cards: 10, decks: 2 },
    })
    expect(d.status.state).toBe('error')
    expect(d.status.recentErrors).toHaveLength(1)
    expect(d.mergeTotals).toEqual({ reports: 0, failures: 0, conflicts: 0 })

    // Rule 3: the report never carries row content, file names or user text.
    raw
      .prepare(
        `INSERT INTO "decks" ("name","created_at") VALUES ('SECRET-ROW-CONTENT-XQ7','2026-03-04T00:00:00.000Z')`,
      )
      .run()
    const again = getSyncDiagnostics(raw)
    expect(JSON.stringify(again)).not.toContain('SECRET-ROW-CONTENT-XQ7')
    sqlite.close()
  })

  it('reads the last merge with its per-table details', async () => {
    const a = createDb()
    const b = createDb()
    seedSettings(b.raw, 37, '2026-02-01T00:00:00.000Z')
    await mergeBackupLogged(backupAll(b.raw), 'cloud-sync', a.raw)
    const d = getSyncDiagnostics(a.raw)
    expect(d.lastMerge?.source).toBe('cloud-sync')
    expect(d.lastMerge?.details?.some((t) => t.table === 'user_settings')).toBe(true)
    expect(d.mergeTotals.reports).toBe(1)
    expect(d.mergeTotals.failures).toBe(0)
    a.sqlite.close()
    b.sqlite.close()
  })
})

describe('getSyncDiagnostics conflict records (HIS-049)', () => {
  it('lists the newest settled conflicts with the columns that disagreed', async () => {
    const a = createDb()
    const b = createDb()
    seedSettings(a.raw, 11, '2026-01-01T00:00:00.000Z')
    seedSettings(b.raw, 37, '2026-02-01T00:00:00.000Z')
    await mergeBackupLogged(backupAll(b.raw), 'cloud-sync', a.raw)
    const view = getSyncDiagnostics(a.raw)
    expect(view.mergeTotals.conflicts).toBeGreaterThanOrEqual(1)
    const [first] = view.recentConflicts
    expect(first).toBeDefined()
    expect(first!.table).toBe('user_settings')
    expect(first!.columns).toContain('session_minutes')
    expect(first!.reportId).not.toBeNull()
    expect(first!.winner === 'incoming' || first!.winner === 'local').toBe(true)
    a.sqlite.close()
    b.sqlite.close()
  })
})
