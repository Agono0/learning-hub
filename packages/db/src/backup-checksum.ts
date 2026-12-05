/**
 * Backup integrity checksums (spec 12-history-sync HIS-055).
 *
 * `backupAll` stamps `checksum: { algorithm: 'sha256', tables: { <name>: hex } }` on the envelope.
 * Each digest covers one table's rows in a canonical form (keys sorted, JSON round-tripped), so a
 * file that was edited, truncated or corrupted in transit fails verification per table.
 *
 * Verification is per table and only for tables that are in BOTH the envelope and its checksum
 * map. That keeps cloud sync working, which drops device-local page tables from the snapshot
 * after `backupAll`: a removed table is simply not checked. It also means this detects accidental
 * damage and casual edits; it is not a signature and does not stop someone who recomputes digests.
 * Envelopes from older builds have no checksum and report `absent`, never a failure.
 */
import { sha256Hex } from '@learning-hub/core/crypto-sync'

export interface BackupChecksum {
  algorithm: 'sha256'
  tables: Record<string, string>
}

export type ChecksumStatus = 'verified' | 'mismatch' | 'absent'

export interface ChecksumVerification {
  status: ChecksumStatus
  /** Tables whose digest was compared. */
  checked: number
  /** Table names whose rows do not match their digest, sorted. */
  mismatched: string[]
}

type Row = Record<string, unknown>

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value !== null && typeof value === 'object') {
    const o = value as Record<string, unknown>
    return `{${Object.keys(o)
      .sort()
      .filter((k) => o[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
      .join(',')}}`
  }
  if (typeof value === 'number' && !Number.isFinite(value)) return 'null'
  return JSON.stringify(value) ?? 'null'
}

export function tableDigest(rows: readonly Row[]): string {
  return sha256Hex(canonical(rows))
}

export function computeBackupChecksum(tables: Record<string, readonly Row[]>): BackupChecksum {
  const out: Record<string, string> = {}
  for (const name of Object.keys(tables).sort()) out[name] = tableDigest(tables[name]!)
  return { algorithm: 'sha256', tables: out }
}

export function verifyBackupChecksum(
  tables: Record<string, readonly Row[]>,
  checksum: BackupChecksum | undefined,
): ChecksumVerification {
  if (!checksum || checksum.algorithm !== 'sha256') {
    return { status: 'absent', checked: 0, mismatched: [] }
  }
  const mismatched: string[] = []
  let checked = 0
  for (const name of Object.keys(tables).sort()) {
    const expected = checksum.tables[name]
    if (expected === undefined) continue
    checked++
    if (tableDigest(tables[name]!) !== expected) mismatched.push(name)
  }
  return { status: mismatched.length > 0 ? 'mismatch' : 'verified', checked, mismatched }
}
