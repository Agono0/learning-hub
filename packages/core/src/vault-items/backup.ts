/**
 * Learning HUB: backup manifest, integrity and on-device rotation (ENC-056,
 * ENC-057). The checksum is an integrity check only. It is not a signature
 * and the UI never calls it proof of origin.
 */
import { canonicalJson, sha256Hex } from '../crypto-sync'

export interface BackupManifest {
  schemaVersion: number
  createdAt: string
  tableCounts: Record<string, number>
  checksum: string
}

export interface BackupDocument {
  manifest?: Partial<BackupManifest>
  [table: string]: unknown
}

/** Hex SHA-256 of the canonical JSON of everything except `manifest.checksum`. */
export function manifestChecksum(doc: BackupDocument): string {
  const { manifest, ...rest } = doc
  const { checksum: _drop, ...m } = manifest ?? {}
  void _drop
  return sha256Hex(canonicalJson({ ...rest, manifest: m }))
}

export function buildBackup(
  tables: Record<string, readonly unknown[]>,
  schemaVersion: number,
  createdAt: string,
): BackupDocument {
  const tableCounts = Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length]))
  const doc: BackupDocument = { ...tables, manifest: { schemaVersion, createdAt, tableCounts } }
  return { ...doc, manifest: { ...doc.manifest, checksum: manifestChecksum(doc) } }
}

export type BackupVerdict =
  | { ok: true }
  | { ok: false; error: 'not_a_backup' }
  | { ok: false; error: 'checksum_mismatch'; expected: string; actual: string }
  | { ok: false; error: 'count_mismatch'; table: string }

/**
 * A document with no manifest is not a backup, unless it is a legacy export,
 * which has its own reader. A mismatch names both values. Counts are checked
 * after the checksum.
 */
export function verifyBackup(doc: BackupDocument, isLegacyExport = false): BackupVerdict {
  const m = doc.manifest
  if (!m || typeof m !== 'object' || typeof m.checksum !== 'string') {
    return isLegacyExport ? { ok: true } : { ok: false, error: 'not_a_backup' }
  }
  const actual = manifestChecksum(doc)
  if (actual !== m.checksum)
    return { ok: false, error: 'checksum_mismatch', expected: m.checksum, actual }
  for (const [table, n] of Object.entries(m.tableCounts ?? {})) {
    const rows = doc[table]
    if (!Array.isArray(rows) || rows.length !== n)
      return { ok: false, error: 'count_mismatch', table }
  }
  return { ok: true }
}

export const KEEP_BACKUPS = 3
export const MAX_FOLDER_BYTES = 500 * 1024 * 1024
export const BACKUP_INTERVAL_MS = 24 * 60 * 60 * 1000

export interface BackupFile {
  name: string
  createdAt: number
  bytes: number
  verified: boolean
}

/** An automatic backup runs at app start when the last one is over 24 hours old. */
export function backupDue(files: readonly BackupFile[], nowMs: number): boolean {
  const good = files.filter((f) => f.verified)
  if (good.length === 0) return true
  return nowMs - Math.max(...good.map((f) => f.createdAt)) >= BACKUP_INTERVAL_MS
}

export interface RotationPlan {
  delete: string[]
  /** A backup was dropped for size, and the UI says so. */
  droppedForSize: boolean
}

/**
 * After a new file is written and checked: a file that failed verification is
 * deleted at once and the previous files stay. Otherwise keep the newest
 * three, then drop the oldest until the folder fits under the cap.
 */
export function planRotation(files: readonly BackupFile[]): RotationPlan {
  const remove = new Set(files.filter((f) => !f.verified).map((f) => f.name))
  const good = files.filter((f) => f.verified).sort((a, b) => b.createdAt - a.createdAt)
  good.slice(KEEP_BACKUPS).forEach((f) => remove.add(f.name))
  let kept = good.slice(0, KEEP_BACKUPS)
  let total = kept.reduce((n, f) => n + f.bytes, 0)
  let dropped = false
  while (total > MAX_FOLDER_BYTES && kept.length > 1) {
    const oldest = kept[kept.length - 1]!
    remove.add(oldest.name)
    total -= oldest.bytes
    kept = kept.slice(0, -1)
    dropped = true
  }
  return { delete: [...remove].sort(), droppedForSize: dropped }
}

/** Plain backups warn once on the settings page, only when no passphrase is set. */
export function shouldWarnPlainBackup(passphraseSet: boolean, warnedBefore: boolean): boolean {
  return !passphraseSet && !warnedBefore
}
