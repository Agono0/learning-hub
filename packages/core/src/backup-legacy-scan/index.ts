/**
 * Rules for the legacy backup scan: does a backup file made before the export filter existed hold
 * tables that should never have left the device, and has this install pushed to a cloud copy.
 *
 * Pure: the caller passes the watched table names and the cloud settings, nothing is read from
 * disk or the database here. Nothing in this module writes, repairs or rotates anything. It only
 * answers "does this file hold them" and "was a cloud copy ever made".
 */

export type LegacyScanStatus = 'clean' | 'flagged' | 'encrypted' | 'unreadable'

export interface LegacyScanResult {
  status: LegacyScanStatus
  /** How many watched tables hold at least one row. */
  flaggedTables: number
  /** Total rows across those tables. */
  flaggedRows: number
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Scan a parsed plain backup file. `encrypted` is for a file the caller already knows is an
 * encrypted envelope: it cannot be read without its passphrase, so it is reported as such rather
 * than as clean. The result carries counts only, never table names or row content.
 */
export function scanBackupFile(
  doc: unknown,
  watched: readonly string[],
  opts: { encrypted?: boolean } = {},
): LegacyScanResult {
  if (opts.encrypted) return { status: 'encrypted', flaggedTables: 0, flaggedRows: 0 }
  if (!isRecord(doc) || !isRecord(doc.tables)) {
    return { status: 'unreadable', flaggedTables: 0, flaggedRows: 0 }
  }
  let flaggedTables = 0
  let flaggedRows = 0
  for (const name of watched) {
    const rows = doc.tables[name]
    if (Array.isArray(rows) && rows.length > 0) {
      flaggedTables += 1
      flaggedRows += rows.length
    }
  }
  return { status: flaggedTables > 0 ? 'flagged' : 'clean', flaggedTables, flaggedRows }
}

export type CloudCopyState = 'not_configured' | 'never_synced' | 'protected' | 'treat_as_exposed'

export interface CloudCopyInput {
  provider: string
  encryptionEnabled: boolean
  lastSyncedAt: string | null
}

/**
 * What a learner should assume about their cloud copy. Anything pushed to a provider before the
 * fix with end-to-end encryption off is treated as exposed. With encryption on, pushes were
 * encrypted with the learner's passphrase, so the copy is reported as protected. This cannot tell
 * when encryption was switched on, so a learner who turned it on later should treat earlier
 * pushes as exposed; the screen says so.
 */
export function cloudCopyState(c: CloudCopyInput): CloudCopyState {
  if (c.provider === 'none' || c.provider === '') return 'not_configured'
  if (c.lastSyncedAt === null || c.lastSyncedAt === '') return 'never_synced'
  return c.encryptionEnabled ? 'protected' : 'treat_as_exposed'
}
