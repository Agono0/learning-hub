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
import { z } from 'zod'
import {
  CHUNK_ENCODINGS,
  ChunkError,
  LAN_CHUNK_CAP_BYTES,
  sha256HexBytes,
  splitRecords,
  type ChunkHeader,
} from './chunks'

const sha256Schema = z.string().regex(/^[0-9a-f]{64}$/)

export const recordManifestEntrySchema = z.object({
  index: z.number().int().nonnegative(),
  byteLength: z.number().int().nonnegative(),
  sha256: sha256Schema,
})
export type RecordManifestEntry = z.infer<typeof recordManifestEntrySchema>

export const chunkManifestEntrySchema = z.object({
  index: z.number().int().nonnegative(),
  recordIndex: z.number().int().nonnegative(),
  recordOffset: z.number().int().nonnegative(),
  plainLength: z.number().int().nonnegative().max(LAN_CHUNK_CAP_BYTES),
  encoding: z.enum(CHUNK_ENCODINGS),
  byteLength: z.number().int().nonnegative().max(LAN_CHUNK_CAP_BYTES),
  sha256: sha256Schema,
})
export type ChunkManifestEntry = z.infer<typeof chunkManifestEntrySchema>

export const sessionManifestSchema = z.object({
  v: z.literal(1),
  sessionId: z.string().min(1),
  records: z.array(recordManifestEntrySchema),
  chunks: z.array(chunkManifestEntrySchema),
})
export type SessionManifest = z.infer<typeof sessionManifestSchema>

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
  const parsed = sessionManifestSchema.safeParse(input)
  if (!parsed.success) {
    throw new ChunkError(
      'bad_chunk',
      `manifest invalid: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`,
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
