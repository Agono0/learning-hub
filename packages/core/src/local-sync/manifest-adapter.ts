/**
 * Session manifest construction and resume diffing for local sync (spec 26-local-sync,
 * LSYN-004 rule 4 and LSYN-069 manifest fields).
 *
 * The manifest is the session's reassembly contract: one entry per record with its plaintext
 * length and SHA-256, and one entry per chunk with its record, offset, sizes, encoding and
 * wire SHA-256. It validates on receipt before any payload is fetched or any buffer is
 * allocated (LSYN-069 rule 3), and a resume re-derives it and skips the chunks whose
 * checksums already landed (LSYN-004 rule 4).
 *
 * The manifest itself rides inside the encrypted envelope like every other session payload
 * (LSYN-003); it carries hashes and sizes, never content.
 */
import {
  CHUNK_ENCODINGS,
  ChunkError,
  LAN_CHUNK_CAP_BYTES,
  sha256HexBytes,
  splitRecords,
  type ChunkHeader,
} from './chunks'

const SHA256 = /^[0-9a-f]{64}$/

/** One validation problem: where it is and what zod used to say about it. */
export interface ManifestIssue {
  path: (string | number)[]
  message: string
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const typeName = (v: unknown): string =>
  v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v

function nonNegativeInt(
  v: unknown,
  path: (string | number)[],
  issues: ManifestIssue[],
): number | undefined {
  if (typeof v !== 'number') {
    issues.push({ path, message: `Invalid input: expected number, received ${typeName(v)}` })
    return undefined
  }
  if (!Number.isInteger(v)) {
    issues.push({ path, message: 'Invalid input: expected int, received number' })
    return undefined
  }
  if (v < 0) {
    issues.push({ path, message: 'Too small: expected number to be >=0' })
    return undefined
  }
  return v
}

function cappedInt(
  v: unknown,
  path: (string | number)[],
  max: number,
  issues: ManifestIssue[],
): number | undefined {
  const parsed = nonNegativeInt(v, path, issues)
  if (parsed === undefined) return undefined
  if (parsed > max) {
    issues.push({ path, message: `Too big: expected number to be <=${max}` })
    return undefined
  }
  return parsed
}

function sha256(
  v: unknown,
  path: (string | number)[],
  issues: ManifestIssue[],
): string | undefined {
  if (typeof v !== 'string') {
    issues.push({ path, message: `Invalid input: expected string, received ${typeName(v)}` })
    return undefined
  }
  if (!SHA256.test(v)) {
    issues.push({ path, message: 'Invalid string: must match pattern /^[0-9a-f]{64}$/' })
    return undefined
  }
  return v
}

export interface RecordManifestEntry {
  index: number
  byteLength: number
  sha256: string
}

export interface ChunkManifestEntry {
  index: number
  recordIndex: number
  recordOffset: number
  plainLength: number
  encoding: (typeof CHUNK_ENCODINGS)[number]
  byteLength: number
  sha256: string
}

export interface SessionManifest {
  v: 1
  sessionId: string
  records: RecordManifestEntry[]
  chunks: ChunkManifestEntry[]
}

function validateRecordEntry(
  raw: unknown,
  path: (string | number)[],
  issues: ManifestIssue[],
): void {
  if (!isObject(raw)) {
    issues.push({ path, message: `Invalid input: expected object, received ${typeName(raw)}` })
    return
  }
  nonNegativeInt(raw.index, [...path, 'index'], issues)
  nonNegativeInt(raw.byteLength, [...path, 'byteLength'], issues)
  sha256(raw.sha256, [...path, 'sha256'], issues)
}

function validateChunkEntry(
  raw: unknown,
  path: (string | number)[],
  issues: ManifestIssue[],
): void {
  if (!isObject(raw)) {
    issues.push({ path, message: `Invalid input: expected object, received ${typeName(raw)}` })
    return
  }
  nonNegativeInt(raw.index, [...path, 'index'], issues)
  nonNegativeInt(raw.recordIndex, [...path, 'recordIndex'], issues)
  nonNegativeInt(raw.recordOffset, [...path, 'recordOffset'], issues)
  cappedInt(raw.plainLength, [...path, 'plainLength'], LAN_CHUNK_CAP_BYTES, issues)
  const encoding = raw.encoding
  if (typeof encoding !== 'string' || !(CHUNK_ENCODINGS as readonly string[]).includes(encoding)) {
    issues.push({
      path: [...path, 'encoding'],
      message: `Invalid option: expected one of ${CHUNK_ENCODINGS.map((e) => `"${e}"`).join('|')}`,
    })
  }
  cappedInt(raw.byteLength, [...path, 'byteLength'], LAN_CHUNK_CAP_BYTES, issues)
  sha256(raw.sha256, [...path, 'sha256'], issues)
}

/**
 * Validate a received manifest against the same contract the schema held: `v` is exactly 1, a
 * session id is present, every entry carries its index, lengths and SHA-256, and no chunk is
 * larger than the LAN cap. Non-strict, as the schema was: unknown keys are dropped.
 */
export function validateSessionManifestShape(
  input: unknown,
): { data: SessionManifest } | { issues: ManifestIssue[] } {
  if (!isObject(input)) {
    return {
      issues: [
        { path: [], message: `Invalid input: expected object, received ${typeName(input)}` },
      ],
    }
  }
  const issues: ManifestIssue[] = []
  if (input.v !== 1) issues.push({ path: ['v'], message: 'Invalid input: expected 1' })
  const sessionId = input.sessionId
  if (typeof sessionId !== 'string') {
    issues.push({
      path: ['sessionId'],
      message: `Invalid input: expected string, received ${typeName(sessionId)}`,
    })
  } else if (sessionId.length < 1) {
    issues.push({
      path: ['sessionId'],
      message: 'Too small: expected string to have >=1 characters',
    })
  }
  const records = input.records
  if (!Array.isArray(records)) {
    issues.push({
      path: ['records'],
      message: `Invalid input: expected array, received ${typeName(records)}`,
    })
  } else {
    records.forEach((entry, i) => validateRecordEntry(entry, ['records', i], issues))
  }
  const chunks = input.chunks
  if (!Array.isArray(chunks)) {
    issues.push({
      path: ['chunks'],
      message: `Invalid input: expected array, received ${typeName(chunks)}`,
    })
  } else {
    chunks.forEach((entry, i) => validateChunkEntry(entry, ['chunks', i], issues))
  }
  if (issues.length > 0) return { issues }
  return {
    data: {
      v: 1,
      sessionId: sessionId as string,
      records: (records as Record<string, unknown>[]).map((r) => ({
        index: r.index as number,
        byteLength: r.byteLength as number,
        sha256: r.sha256 as string,
      })),
      chunks: (chunks as Record<string, unknown>[]).map((c) => ({
        index: c.index as number,
        recordIndex: c.recordIndex as number,
        recordOffset: c.recordOffset as number,
        plainLength: c.plainLength as number,
        encoding: c.encoding as ChunkManifestEntry['encoding'],
        byteLength: c.byteLength as number,
        sha256: c.sha256 as string,
      })),
    },
  }
}

export interface BuiltManifest {
  manifest: SessionManifest
  /** Wire payloads aligned with `manifest.chunks`. */
  payloads: Uint8Array[]
}

/**
 * Packs records into chunks and returns the manifest plus the wire payloads. Record
 * checksums cover the plaintext; chunk checksums cover the wire bytes (see chunks.ts).
 */
export async function buildSessionManifest(
  sessionId: string,
  records: Uint8Array[],
  options: { targetBytes?: number; alreadyCompressed?: boolean } = {},
): Promise<BuiltManifest> {
  const { headers, payloads } = await splitRecords(sessionId, records, options)
  const recordEntries: RecordManifestEntry[] = []
  for (let index = 0; index < records.length; index++) {
    recordEntries.push({
      index,
      byteLength: records[index].length,
      sha256: await sha256HexBytes(records[index]),
    })
  }
  const chunkEntries: ChunkManifestEntry[] = headers.map((h: ChunkHeader) => ({
    index: h.index,
    recordIndex: h.recordIndex,
    recordOffset: h.recordOffset,
    plainLength: h.plainLength,
    encoding: h.encoding,
    byteLength: h.byteLength,
    sha256: h.sha256,
  }))
  const manifest: SessionManifest = {
    v: 1,
    sessionId,
    records: recordEntries,
    chunks: chunkEntries,
  }
  validateSessionManifest(manifest)
  return { manifest, payloads }
}

function assertContiguousIndexes(kind: string, indexes: number[]): void {
  for (let i = 0; i < indexes.length; i++) {
    if (indexes[i] !== i) {
      throw new ChunkError('bad_chunk', `manifest ${kind} indexes not contiguous at position ${i}`)
    }
  }
}

/**
 * Validates a received manifest: schema, size caps before any allocation, contiguous record
 * and chunk indexes, and per-record slices that chain from offset 0 to the record's full
 * plaintext length with no gaps or overlaps (LSYN-069 rules 2 and 3).
 */
export function validateSessionManifest(input: unknown): SessionManifest {
  const parsed = validateSessionManifestShape(input)
  if ('issues' in parsed) {
    throw new ChunkError(
      'bad_chunk',
      `manifest invalid: ${parsed.issues[0]?.message ?? 'schema mismatch'}`,
    )
  }
  const manifest = parsed.data
  assertContiguousIndexes(
    'record',
    manifest.records.map((r) => r.index),
  )
  assertContiguousIndexes(
    'chunk',
    manifest.chunks.map((c) => c.index),
  )

  const slicesByRecord = new Map<number, ChunkManifestEntry[]>()
  for (const chunk of manifest.chunks) {
    if (chunk.recordIndex >= manifest.records.length) {
      throw new ChunkError(
        'bad_chunk',
        `chunk ${chunk.index} references unknown record ${chunk.recordIndex}`,
      )
    }
    const list = slicesByRecord.get(chunk.recordIndex) ?? []
    list.push(chunk)
    slicesByRecord.set(chunk.recordIndex, list)
  }
  for (const record of manifest.records) {
    const slices = (slicesByRecord.get(record.index) ?? []).sort(
      (a, b) => a.recordOffset - b.recordOffset,
    )
    if (slices.length === 0) {
      throw new ChunkError('bad_chunk', `record ${record.index} has no chunks`)
    }
    let expected = 0
    for (const slice of slices) {
      if (slice.recordOffset !== expected) {
        throw new ChunkError(
          'bad_chunk',
          `record ${record.index} slices not contiguous at offset ${expected}`,
        )
      }
      expected += slice.plainLength
    }
    if (expected !== record.byteLength) {
      throw new ChunkError(
        'bad_chunk',
        `record ${record.index} slices cover ${expected} bytes, expected ${record.byteLength}`,
      )
    }
  }
  return manifest
}

/**
 * Resume diff (LSYN-004 rule 4): given the re-derived manifest and the checksums the
 * receiver already acknowledges, returns the chunks still to send, in order.
 */
export function diffManifestForResume(
  manifest: SessionManifest,
  landedChunkSha256: ReadonlySet<string>,
): ChunkManifestEntry[] {
  return manifest.chunks.filter((chunk) => !landedChunkSha256.has(chunk.sha256))
}
