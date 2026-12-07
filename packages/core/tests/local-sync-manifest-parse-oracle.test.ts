import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { CHUNK_ENCODINGS, LAN_CHUNK_CAP_BYTES } from '../src/local-sync/chunks'
import {
  validateSessionManifest,
  validateSessionManifestShape,
  type SessionManifest,
} from '../src/local-sync/manifest-adapter'

// Oracles: the three schemas this change removed, copied verbatim.
const sha256Schema = z.string().regex(/^[0-9a-f]{64}$/)

const recordManifestEntrySchemaOracle = z.object({
  index: z.number().int().nonnegative(),
  byteLength: z.number().int().nonnegative(),
  sha256: sha256Schema,
})

const chunkManifestEntrySchemaOracle = z.object({
  index: z.number().int().nonnegative(),
  recordIndex: z.number().int().nonnegative(),
  recordOffset: z.number().int().nonnegative(),
  plainLength: z.number().int().nonnegative().max(LAN_CHUNK_CAP_BYTES),
  encoding: z.enum(CHUNK_ENCODINGS),
  byteLength: z.number().int().nonnegative().max(LAN_CHUNK_CAP_BYTES),
  sha256: sha256Schema,
})

const sessionManifestSchemaOracle = z.object({
  v: z.literal(1),
  sessionId: z.string().min(1),
  records: z.array(recordManifestEntrySchemaOracle),
  chunks: z.array(chunkManifestEntrySchemaOracle),
})

/** What `validateSessionManifest` threw before the conversion, for the schema half. */
function oracleOutcome(
  input: unknown,
): { ok: true; data: SessionManifest } | { ok: false; message: string } {
  const parsed = sessionManifestSchemaOracle.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      message: `manifest invalid: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`,
    }
  }
  return { ok: true, data: parsed.data as SessionManifest }
}

function outcome(
  input: unknown,
): { ok: true; data: SessionManifest } | { ok: false; message: string } {
  try {
    return { ok: true, data: validateSessionManifest(input) }
  } catch (error) {
    return { ok: false, message: (error as Error).message }
  }
}

const SHA = 'a'.repeat(64)
const ENC = CHUNK_ENCODINGS[0]

const MANIFEST = {
  v: 1,
  sessionId: 'session-1',
  records: [{ index: 0, byteLength: 4, sha256: SHA }],
  chunks: [
    {
      index: 0,
      recordIndex: 0,
      recordOffset: 0,
      plainLength: 4,
      encoding: ENC,
      byteLength: 4,
      sha256: SHA,
    },
  ],
}

const CASES: unknown[] = [
  MANIFEST,
  { ...MANIFEST, v: 2 },
  { ...MANIFEST, v: '1' },
  { ...MANIFEST, v: undefined },
  { ...MANIFEST, sessionId: '' },
  { ...MANIFEST, sessionId: 5 },
  { ...MANIFEST, records: [{ index: -1, byteLength: 4, sha256: SHA }] },
  { ...MANIFEST, records: [{ index: 1.5, byteLength: 4, sha256: SHA }] },
  { ...MANIFEST, records: [{ index: 0, byteLength: -2, sha256: SHA }] },
  { ...MANIFEST, records: [{ index: 0, byteLength: 4, sha256: 'zz' }] },
  { ...MANIFEST, records: [{ index: 0, byteLength: 4, sha256: SHA.toUpperCase() }] },
  { ...MANIFEST, records: [{ index: 0, byteLength: 4 }] },
  { ...MANIFEST, records: [{ index: 0, byteLength: 4, sha256: SHA, extra: 1 }] },
  { ...MANIFEST, records: 'x' },
  { ...MANIFEST, chunks: [{ ...MANIFEST.chunks[0], encoding: 'brotli' }] },
  { ...MANIFEST, chunks: [{ ...MANIFEST.chunks[0], plainLength: LAN_CHUNK_CAP_BYTES + 1 }] },
  { ...MANIFEST, chunks: [{ ...MANIFEST.chunks[0], byteLength: LAN_CHUNK_CAP_BYTES + 1 }] },
  { ...MANIFEST, chunks: [{ ...MANIFEST.chunks[0], recordIndex: undefined }] },
  { ...MANIFEST, chunks: [{ ...MANIFEST.chunks[0], recordOffset: -1 }] },
  { ...MANIFEST, chunks: [{ ...MANIFEST.chunks[0], plainLength: 4, sha256: 'nope' }] },
  { ...MANIFEST, chunks: null },
  { ...MANIFEST, unknownKey: 'dropped' },
  null,
  5,
  'manifest',
  [],
]

describe('session manifest conversion', () => {
  it.each(CASES.map((v, i) => [i, v] as const))(
    'agrees with the oracle on case %i',
    (_i, input) => {
      expect(outcome(input)).toEqual(oracleOutcome(input))
    },
  )

  it('agrees on the validated shape, including the stripped unknown key', () => {
    const ours = validateSessionManifestShape({ ...MANIFEST, unknownKey: 'dropped' })
    expect('data' in ours).toBe(true)
    if (!('data' in ours)) return
    expect(ours.data).toEqual(
      sessionManifestSchemaOracle.parse({ ...MANIFEST, unknownKey: 'dropped' }),
    )
  })

  it('reports the first issue at its path', () => {
    const ours = validateSessionManifestShape({
      ...MANIFEST,
      records: [{ index: 0, byteLength: 4, sha256: 'zz' }],
    })
    expect('issues' in ours).toBe(true)
    if (!('issues' in ours)) return
    expect(ours.issues[0].path).toEqual(['records', 0, 'sha256'])
  })
})
