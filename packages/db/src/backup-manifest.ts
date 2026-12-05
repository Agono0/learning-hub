/**
 * Backup manifest and integrity (spec 27 ENC-056).
 *
 * A backup document carries a `manifest` object: `schemaVersion`, `createdAt`, `tableCounts` and
 * `checksum`. The checksum is the hex SHA-256 of the canonical JSON of the whole document with the
 * `manifest.checksum` field removed, so it covers the manifest's own other fields and every table. It
 * detects a truncated or edited file before a restore. It is an integrity check, never a signature: the
 * words here and in any UI say "integrity", not "signed".
 *
 * This sits beside the per-table digests in `backup-checksum.ts` (HIS-055), which stay as they are and
 * keep catching which table was damaged; the manifest adds one whole-document check and the counts.
 *
 * Failure codes, all with the two values named so a person can see what differed:
 * - `not_a_backup`: no manifest and not a recognised legacy export (a legacy export has its own reader).
 * - `checksum_mismatch`: the stored and the recomputed checksum differ.
 * - `count_mismatch`: a table's row count differs from `tableCounts`.
 * - `manifest_invalid`: the manifest is present but malformed.
 *
 * For an encrypted backup the caller decrypts first and verifies after, so a wrong passphrase is
 * reported before any integrity message (ENC-005, ENC-056 rule 6).
 */
import { canonicalJson, sha256Hex } from '@learning-hub/core/crypto-sync'

export interface WholeBackupManifest {
  schemaVersion: number
  createdAt: string
  tableCounts: Record<string, number>
  /** Lowercase hex SHA-256, 64 characters. */
  checksum: string
}

export type ManifestFailureCode =
  'not_a_backup' | 'checksum_mismatch' | 'count_mismatch' | 'manifest_invalid'

export type ManifestVerification =
  | { ok: true; kind: 'manifest'; manifest: WholeBackupManifest }
  | { ok: true; kind: 'legacy' }
  | {
      ok: false
      code: ManifestFailureCode
      /** The value the file claims, when the failure is a mismatch. */
      expected?: string
      /** The value this device computed, when the failure is a mismatch. */
      actual?: string
      /** Tables whose counts differ, sorted, for `count_mismatch`. */
      tables?: string[]
    }

const HEX64 = /^[0-9a-f]{64}$/

type Doc = Record<string, unknown>

function isRecord(v: unknown): v is Doc {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** Row counts per table from a `tables` map. */
export function countTables(tables: Record<string, readonly unknown[]>): Record<string, number> {
  const out: Record<string, number> = {}
  for (const name of Object.keys(tables).sort()) out[name] = tables[name]!.length
  return out
}

/** Checksum of a document: canonical JSON with `manifest.checksum` removed. */
export function manifestChecksum(doc: Doc): string {
  const manifest = isRecord(doc.manifest) ? { ...doc.manifest } : {}
  delete manifest.checksum
  return sha256Hex(canonicalJson({ ...doc, manifest }))
}

/**
 * Add a manifest to a backup document that has a `tables` map. Returns a new document; the input is not
 * changed. `createdAt` is taken from the document's `exportedAt` unless given.
 */
export function withManifest<T extends { tables: Record<string, readonly unknown[]> }>(
  doc: T & { exportedAt?: string },
  opts: { schemaVersion: number; createdAt?: string },
): T & { manifest: WholeBackupManifest } {
  const base: Doc = { ...(doc as unknown as Doc) }
  delete base.manifest
  const partial = {
    schemaVersion: opts.schemaVersion,
    createdAt: opts.createdAt ?? doc.exportedAt ?? new Date().toISOString(),
    tableCounts: countTables(doc.tables),
  }
  const checksum = manifestChecksum({ ...base, manifest: partial })
  return { ...(base as unknown as T), manifest: { ...partial, checksum } }
}

function validManifest(m: unknown): m is WholeBackupManifest {
  if (!isRecord(m)) return false
  if (!Number.isInteger(m.schemaVersion) || (m.schemaVersion as number) < 1) return false
  if (typeof m.createdAt !== 'string' || m.createdAt.length === 0) return false
  if (typeof m.checksum !== 'string' || !HEX64.test(m.checksum)) return false
  if (!isRecord(m.tableCounts)) return false
  return Object.values(m.tableCounts).every((n) => Number.isInteger(n) && (n as number) >= 0)
}

/**
 * A legacy export is the pre-manifest envelope: a `version` number and a `tables` map and no manifest.
 * Those keep their own reader and are accepted here as `legacy`, never as a verified backup.
 */
function looksLegacy(doc: Doc): boolean {
  return Number.isInteger(doc.version) && isRecord(doc.tables)
}

/** Verify a decoded backup document. Never throws; returns a typed result. */
export function verifyBackupManifest(input: unknown): ManifestVerification {
  if (!isRecord(input)) return { ok: false, code: 'not_a_backup' }
  if (input.manifest === undefined) {
    return looksLegacy(input) ? { ok: true, kind: 'legacy' } : { ok: false, code: 'not_a_backup' }
  }
  if (!validManifest(input.manifest)) return { ok: false, code: 'manifest_invalid' }
  const manifest = input.manifest
  const actual = manifestChecksum(input)
  if (actual !== manifest.checksum) {
    return { ok: false, code: 'checksum_mismatch', expected: manifest.checksum, actual }
  }
  if (isRecord(input.tables)) {
    const counted = countTables(input.tables as Record<string, readonly unknown[]>)
    const names = new Set([...Object.keys(counted), ...Object.keys(manifest.tableCounts)])
    const bad = [...names].filter((n) => counted[n] !== manifest.tableCounts[n]).sort()
    if (bad.length > 0) return { ok: false, code: 'count_mismatch', tables: bad }
  }
  return { ok: true, kind: 'manifest', manifest }
}

/** The wording the restore dialog uses. It says integrity, never signature (ENC-056 rule 5). */
export const INTEGRITY_OK_TEXT = 'File integrity checked'
