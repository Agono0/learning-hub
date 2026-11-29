/**
 * Content fingerprints for exports.
 *
 * The export manifest records a count and a hash per object type (XAR-001
 * rule 2) and a restore compares them (XAR-005 rule 2). The hash must be:
 * - stable across runs and devices (no object-key order dependence),
 * - cheap on a few thousand rows (the whole point is a per-export check),
 * - dependency-free, because `core` runs in the browser webview too.
 *
 * It is FNV-1a over 64 bits, not a cryptographic hash. That is a deliberate
 * choice, written down so nobody mistakes it for an integrity signature: the
 * archive's job here is "did this round-trip change anything", and a
 * collision would need an adversary who can already write the archive. A
 * corruption check on the bytes uses the same function over the raw bytes.
 */

/** 64-bit FNV-1a offset basis and prime, as BigInt literals. */
const FNV_OFFSET = 0xcbf29ce484222325n
const FNV_PRIME = 0x100000001b3n
const UINT64_MASK = 0xffffffffffffffffn

/** FNV-1a 64-bit hash of a UTF-8 string, as 16 lowercase hex characters. */
export function fnv1a64(input: string): string {
  const bytes = new TextEncoder().encode(input)
  let hash = FNV_OFFSET
  for (const byte of bytes) {
    hash ^= BigInt(byte)
    hash = (hash * FNV_PRIME) & UINT64_MASK
  }
  return hash.toString(16).padStart(16, '0')
}

/**
 * Deterministic JSON: object keys are sorted at every level, so two rows that
 * differ only in property insertion order hash the same. `undefined` members
 * are dropped the way `JSON.stringify` drops them, so a row read back from
 * SQLite (no undefined) matches the row that was written.
 */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortValue(value))
}

function sortValue(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) return value.map(sortValue)
  if (value instanceof Date) return value.toISOString()
  const source = value as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(source).sort()) {
    if (source[key] === undefined) continue
    out[key] = sortValue(source[key])
  }
  return out
}

export interface ContentFingerprint {
  /** How many rows were hashed. A count mismatch is the first thing a restore reports. */
  count: number
  /** FNV-1a hash over the canonical JSON of every row, in the order given. */
  hash: string
}

/**
 * Fingerprint a list of rows. Order matters: callers pass rows in a stable
 * order (primary key or source path) so two devices agree.
 */
export function contentFingerprint(rows: readonly unknown[]): ContentFingerprint {
  const payload = rows.map((row) => canonicalJson(row)).join('\n')
  return { count: rows.length, hash: fnv1a64(payload) }
}

/** Fingerprint raw bytes (attachments, whole archive payloads). */
export function bytesFingerprint(bytes: Uint8Array): string {
  let hash = FNV_OFFSET
  for (const byte of bytes) {
    hash ^= BigInt(byte)
    hash = (hash * FNV_PRIME) & UINT64_MASK
  }
  return hash.toString(16).padStart(16, '0')
}
