import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  decryptSyncPayload,
  encryptSyncPayload,
  isEncryptedSyncEnvelope,
  parseEncryptedSyncEnvelope,
  validateEncryptedSyncEnvelope,
  type EncryptedSyncEnvelope,
} from '../src/sync-crypto'

// Oracle: the zod definition this change removed, copied verbatim.
const encryptedSyncEnvelopeSchemaOracle = z.object({
  encrypted: z.literal(true),
  v: z.literal(1),
  kdf: z.literal('PBKDF2-SHA256'),
  iterations: z.number().int().min(10_000).max(2_000_000),
  cipher: z.literal('AES-256-GCM'),
  salt: z.string().min(16),
  iv: z.string().min(12),
  ciphertext: z.string().min(16),
  exportedAt: z.string(),
})

const VALID: EncryptedSyncEnvelope = {
  encrypted: true,
  v: 1,
  kdf: 'PBKDF2-SHA256',
  iterations: 210_000,
  cipher: 'AES-256-GCM',
  salt: 'c2FsdHNhbHRzYWx0c2FsdA==',
  iv: 'aXZpdml2aXZpdg==',
  ciphertext: 'Y2lwaGVydGV4dGNpcGhlcnRleHQ=',
  exportedAt: '2026-01-01T00:00:00.000Z',
}

const CASES: unknown[] = [
  null,
  undefined,
  'envelope',
  42,
  [],
  {},
  VALID,
  { ...VALID, encrypted: false },
  { ...VALID, encrypted: 'true' },
  { ...VALID, v: 2 },
  { ...VALID, kdf: 'scrypt' },
  { ...VALID, cipher: 'AES-128-GCM' },
  { ...VALID, iterations: 9_999 },
  { ...VALID, iterations: 10_000 },
  { ...VALID, iterations: 2_000_000 },
  { ...VALID, iterations: 2_000_001 },
  { ...VALID, iterations: 210_000.5 },
  { ...VALID, iterations: '210000' },
  { ...VALID, iterations: Number.NaN },
  { ...VALID, salt: 'short' },
  { ...VALID, salt: 'a'.repeat(15) },
  { ...VALID, salt: 'a'.repeat(16) },
  { ...VALID, iv: 'a'.repeat(11) },
  { ...VALID, iv: 'a'.repeat(12) },
  { ...VALID, ciphertext: 'a'.repeat(15) },
  { ...VALID, ciphertext: 'a'.repeat(16) },
  { ...VALID, exportedAt: 1_766_000_000_000 },
  { ...VALID, exportedAt: undefined },
  { ...VALID, extra: 'dropped' },
  { ...VALID, encrypted: false, iterations: 1, salt: 'x' },
]

const label = (v: unknown) => {
  try {
    return JSON.stringify(v) ?? String(v)
  } catch {
    return String(v)
  }
}

describe('encryptedSyncEnvelopeSchema conversion', () => {
  it.each(CASES.map((v) => [label(v), v] as const))(
    'agrees with the zod oracle on %s',
    (_l, input) => {
      const oracle = encryptedSyncEnvelopeSchemaOracle.safeParse(input)
      const ours = validateEncryptedSyncEnvelope(input)
      expect('data' in ours).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual({ data: oracle.data })
      expect(isEncryptedSyncEnvelope(input)).toBe(oracle.success)
    },
  )

  it('drops unknown keys, because the object was not strict', () => {
    expect(validateEncryptedSyncEnvelope({ ...VALID, extra: 'dropped' })).toEqual({ data: VALID })
  })

  it('reports every bad field in one pass, with paths', () => {
    const result = validateEncryptedSyncEnvelope({
      encrypted: false,
      v: 2,
      kdf: 'scrypt',
      cipher: 'none',
      iterations: 1,
      salt: 'x',
      iv: 'y',
      ciphertext: 'z',
      exportedAt: 5,
    })
    expect('issues' in result).toBe(true)
    if (!('issues' in result)) return
    expect(result.issues.map((i) => i.path.join('.'))).toEqual([
      'encrypted',
      'v',
      'kdf',
      'cipher',
      'iterations',
      'salt',
      'iv',
      'ciphertext',
      'exportedAt',
    ])
  })

  it('parses a real envelope produced by encryptSyncPayload', async () => {
    const envelope = await encryptSyncPayload('{"tables":{}}', 'correct horse battery staple')
    expect(isEncryptedSyncEnvelope(envelope)).toBe(true)
    expect(parseEncryptedSyncEnvelope(envelope)).toEqual(envelope)
    expect(await decryptSyncPayload(envelope, 'correct horse battery staple')).toBe('{"tables":{}}')
  })

  it('throws a named error on a bad envelope instead of a schema dump', () => {
    expect(() => parseEncryptedSyncEnvelope({ ...VALID, iterations: 1 })).toThrow(
      /Invalid encrypted sync envelope: iterations: Number must be greater than or equal to 10000/,
    )
  })
})
