/**
 * Chunk encoding and packing for local sync sessions (spec 26-local-sync, LSYN-068/069).
 *
 * Runtime-neutral: Web Crypto for checksums and CompressionStream for gzip, available in
 * Node 22+, browsers and workers, with no external dependencies. A chunk is the unit that
 * crosses the wire inside one session. Every rule here is enforced on the receiving side
 * before memory is allocated, not only on the sending side (LSYN-069 rule 3).
 *
 * Encoding contract (LSYN-068 rule 1, recorded here before code ships): a chunk frame is a
 * JSON header (`ChunkHeader`) carried by the session protocol, plus `byteLength` raw payload
 * bytes. The payload is either the plaintext record slice (`identity`) or that slice
 * gzip-compressed (`gzip`); the header `encoding` field is the compression marker LSYN-068
 * rule 3 requires, and a receiver that meets any other marker rejects the chunk.
 *
 * Rules encoded here:
 * - Compression runs per chunk, only when it wins, only at 1 KB or above, and never on
 *   content the caller marks already compressed (images, archives) (LSYN-068 rule 2).
 * - Compression always precedes encryption: this module accepts only plaintext, and callers
 *   wrap the result in the sync envelope afterwards (LSYN-068 rule 4, DISC-012).
 * - LAN chunks target 256 KB with a 1 MB hard cap; BLE callers pass their negotiated MTU as
 *   `targetBytes` instead (LSYN-069 rule 1; sizes are spec proposals).
 * - A record larger than the cap splits across chunks at byte boundaries, and the per-record
 *   SHA-256 in the session manifest proves exact reassembly (LSYN-069 rule 2).
 * - Chunk size adapts down on failure bursts, never up within a session (LSYN-069 rule 4).
 */
import type { WireErrorCode } from './protocol'

/** LAN chunk target in bytes (LSYN-069 rule 1, proposal). */
export const LAN_CHUNK_TARGET_BYTES = 256 * 1024

/** LAN chunk hard cap in bytes; receivers reject above this before allocating (LSYN-069 rules 1 and 3). */
export const LAN_CHUNK_CAP_BYTES = 1024 * 1024

/** Below this size compression is skipped outright (LSYN-068 rule 2). */
export const COMPRESSION_MIN_BYTES = 1024

/** The adaptive sizer never goes below this (LSYN-069 rule 4). */
export const ADAPTIVE_CHUNK_FLOOR_BYTES = 16 * 1024

/** Known compression markers. Anything else rejects as `bad_chunk` (LSYN-068 rule 3). */
export const CHUNK_ENCODINGS = ['identity', 'gzip'] as const
export type ChunkEncoding = (typeof CHUNK_ENCODINGS)[number]

/** One chunk's header. `byteLength` and `sha256` describe the payload as sent on the wire. */
export interface ChunkHeader {
  sessionId: string
  index: number
  recordIndex: number
  /** Plaintext offset of this slice inside its record, for reassembly. */
  recordOffset: number
  /** Plaintext length of this slice; bounds the decode buffer (LSYN-069 rule 3). */
  plainLength: number
  encoding: ChunkEncoding
  byteLength: number
  sha256: string
}

export class ChunkError extends Error {
  readonly code: WireErrorCode
  constructor(code: WireErrorCode, message: string) {
    super(message)
    this.name = 'ChunkError'
    this.code = code
  }
}

function subtle(): SubtleCrypto {
  const c = (globalThis as { crypto?: Crypto }).crypto
  if (!c || !c.subtle) {
    throw new Error('local-sync chunks: Web Crypto is not available in this runtime')
  }
  return c.subtle
}

/** SHA-256 of the given bytes, lowercase hex. Used for wire payloads and plaintext records. */
export async function sha256HexBytes(bytes: Uint8Array): Promise<string> {
  const digest = await subtle().digest('SHA-256', bytes as BufferSource)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

async function gzipCompress(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

async function gzipDecompress(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** Pre-allocation size gate. Anything above the hard cap is rejected before a buffer exists. */
export function assertChunkSizeWithinCap(byteLength: number): void {
  if (!Number.isInteger(byteLength) || byteLength < 0 || byteLength > LAN_CHUNK_CAP_BYTES) {
    throw new ChunkError(
      'bad_chunk',
      `chunk byteLength ${byteLength} outside 0..${LAN_CHUNK_CAP_BYTES}`,
    )
  }
}

/**
 * Validates an incoming header's shape and markers before any payload is read. Unknown
 * encoding markers reject as `bad_chunk` (LSYN-068 rule 3); sizes gate pre-allocation.
 */
export function validateChunkHeader(header: unknown): ChunkHeader {
  if (typeof header !== 'object' || header === null) {
    throw new ChunkError('bad_chunk', 'chunk header is not an object')
  }
  const h = header as Record<string, unknown>
  if (typeof h.sessionId !== 'string' || h.sessionId.length === 0) {
    throw new ChunkError('bad_chunk', 'chunk header has no session id')
  }
  for (const field of ['index', 'recordIndex', 'recordOffset', 'plainLength'] as const) {
    if (!Number.isInteger(h[field]) || (h[field] as number) < 0) {
      throw new ChunkError('bad_chunk', `chunk header field ${field} is not a non-negative integer`)
    }
  }
  if (!(CHUNK_ENCODINGS as readonly string[]).includes(h.encoding as string)) {
    throw new ChunkError('bad_chunk', `unknown chunk encoding marker ${JSON.stringify(h.encoding)}`)
  }
  if (typeof h.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(h.sha256)) {
    throw new ChunkError('bad_chunk', 'chunk header checksum is not a SHA-256 hex string')
  }
  assertChunkSizeWithinCap(h.byteLength as number)
  assertChunkSizeWithinCap(h.plainLength as number)
  return h as unknown as ChunkHeader
}

/**
 * Compresses a plaintext chunk payload when it wins (LSYN-068 rule 2). Input must be
 * plaintext: compression runs before envelope encryption, never after (LSYN-068 rule 4).
 */
export async function prepareChunkPayload(
  plain: Uint8Array,
  options: { alreadyCompressed?: boolean } = {},
): Promise<{ payload: Uint8Array; encoding: ChunkEncoding }> {
  if (plain.length >= COMPRESSION_MIN_BYTES && !options.alreadyCompressed) {
    const compressed = await gzipCompress(plain)
    if (compressed.length < plain.length) {
      return { payload: compressed, encoding: 'gzip' }
    }
  }
  return { payload: plain, encoding: 'identity' }
}

/**
 * Verifies an incoming payload against its header (length, then SHA-256) and decodes it.
 * The checksum covers the wire bytes, so tampering is caught before decompression.
 */
export async function verifyAndDecodeChunk(
  header: ChunkHeader,
  payload: Uint8Array,
): Promise<Uint8Array> {
  assertChunkSizeWithinCap(payload.length)
  if (payload.length !== header.byteLength) {
    throw new ChunkError(
      'bad_chunk',
      `chunk ${header.index} payload length ${payload.length} != header ${header.byteLength}`,
    )
  }
  const digest = await sha256HexBytes(payload)
  if (digest !== header.sha256) {
    throw new ChunkError('bad_chunk', `chunk ${header.index} checksum mismatch`)
  }
  if (header.encoding === 'gzip') {
    return gzipDecompress(payload)
  }
  return payload
}

export interface PackedChunks {
  headers: ChunkHeader[]
  /** Wire payloads in the same order as `headers`. */
  payloads: Uint8Array[]
}

/**
 * Splits records into chunks. One chunk carries exactly one slice of exactly one record, so
 * reassembly is per record and a large record splits at byte boundaries with its offsets in
 * the headers (LSYN-069 rule 2). `targetBytes` defaults to the LAN target and may be the BLE
 * negotiated MTU instead; it may never exceed the hard cap.
 */
export async function splitRecords(
  sessionId: string,
  records: Uint8Array[],
  options: { targetBytes?: number; alreadyCompressed?: boolean } = {},
): Promise<PackedChunks> {
  const target = options.targetBytes ?? LAN_CHUNK_TARGET_BYTES
  if (!Number.isInteger(target) || target < 1 || target > LAN_CHUNK_CAP_BYTES) {
    throw new ChunkError('bad_chunk', `chunk target ${target} outside 1..${LAN_CHUNK_CAP_BYTES}`)
  }
  const headers: ChunkHeader[] = []
  const payloads: Uint8Array[] = []
  let index = 0
  for (let recordIndex = 0; recordIndex < records.length; recordIndex++) {
    const record = records[recordIndex]
    for (
      let offset = 0;
      offset < record.length || (record.length === 0 && offset === 0);
      offset += target
    ) {
      const slice = record.subarray(offset, Math.min(offset + target, record.length))
      const { payload, encoding } = await prepareChunkPayload(slice, options)
      assertChunkSizeWithinCap(payload.length)
      headers.push({
        sessionId,
        index,
        recordIndex,
        recordOffset: offset,
        plainLength: slice.length,
        encoding,
        byteLength: payload.length,
        sha256: await sha256HexBytes(payload),
      })
      payloads.push(payload)
      index++
      if (record.length === 0) break
    }
  }
  return { headers, payloads }
}

/**
 * Reassembles one record from its decoded plaintext slices, ordered and contiguous by
 * `recordOffset`. Missing or overlapping slices reject as `bad_chunk`; exact reassembly is
 * then proven by the per-record checksum in the session manifest (LSYN-069 rule 2).
 */
export function reassembleRecord(slices: { header: ChunkHeader; plain: Uint8Array }[]): Uint8Array {
  const sorted = [...slices].sort((a, b) => a.header.recordOffset - b.header.recordOffset)
  let expected = 0
  let total = 0
  for (const { header, plain } of sorted) {
    if (header.recordOffset !== expected) {
      throw new ChunkError('bad_chunk', `record slices not contiguous at offset ${expected}`)
    }
    if (plain.length !== header.plainLength) {
      throw new ChunkError(
        'bad_chunk',
        `slice at offset ${expected} decodes to ${plain.length} != header ${header.plainLength}`,
      )
    }
    expected += plain.length
    total += plain.length
  }
  const out = new Uint8Array(total)
  let at = 0
  for (const { plain } of sorted) {
    out.set(plain, at)
    at += plain.length
  }
  return out
}

/**
 * Sender-side chunk size adaptation (LSYN-069 rule 4): failure bursts shrink the target,
 * and nothing ever grows it back within a session. A new session constructs a fresh sizer.
 */
export class AdaptiveChunkSizer {
  private current: number

  constructor(initial: number = LAN_CHUNK_TARGET_BYTES) {
    if (
      !Number.isInteger(initial) ||
      initial < ADAPTIVE_CHUNK_FLOOR_BYTES ||
      initial > LAN_CHUNK_CAP_BYTES
    ) {
      throw new ChunkError(
        'bad_chunk',
        `initial chunk size ${initial} outside ${ADAPTIVE_CHUNK_FLOOR_BYTES}..${LAN_CHUNK_CAP_BYTES}`,
      )
    }
    this.current = initial
  }

  target(): number {
    return this.current
  }

  /** Halves the target once per reported failure, floored at 16 KB. Never increases. */
  recordFailures(count: number): number {
    for (let i = 0; i < count; i++) {
      this.current = Math.max(ADAPTIVE_CHUNK_FLOOR_BYTES, Math.floor(this.current / 2))
    }
    return this.current
  }
}
