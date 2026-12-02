import { describe, expect, it } from 'vitest'
import {
  MAX_ITERATIONS,
  MIN_ITERATIONS,
  SEALED_PADDED_VERSION,
  VaultCryptoError,
  createVaultKey,
  openItem,
  sealItem,
} from '../src/private-vault'
import {
  LENGTH_PREFIX_BYTES,
  MAX_ITEM_BYTES,
  bucketSizes,
  sameBucket,
  splitParts,
} from '../src/vault/padding'

const FAST = { iterations: 10_000 }
const enc = new TextEncoder()

async function codeOf(p: Promise<unknown>): Promise<string> {
  try {
    await p
    return 'no error'
  } catch (e) {
    return e instanceof VaultCryptoError ? e.code : String(e)
  }
}

function b64(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin)
}

/** A row as it was sealed before padding was wired: version 1, no padding, the old associated data. */
async function legacyRow(key: CryptoKey, vaultId: string, itemId: string, text: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: enc.encode(`lh-vault-item/v1|${vaultId}|${itemId}`) },
      key,
      enc.encode(text),
    ),
  )
  return { v: 1 as const, iv: b64(iv), ciphertext: b64(ct) }
}

const ctBytes = (sealed: { ciphertext: string }) => atob(sealed.ciphertext).length

describe('padding on the live seal and open path (ENC-161)', () => {
  it('round-trips a plaintext through seal and open', async () => {
    const { key } = await createVaultKey('correct horse', 'v1', FAST)
    for (const text of ['', 'a', 'the secret', 'x'.repeat(700)]) {
      const sealed = await sealItem(key, 'v1', 'i1', text)
      expect(await openItem(key, 'v1', 'i1', sealed)).toBe(text)
    }
  })

  it('lands every sealed body on a bucket boundary, so the exact length is gone', async () => {
    const { key } = await createVaultKey('correct horse', 'v1', FAST)
    const buckets = bucketSizes()
    for (const size of [1, 100, 252, 253, 300, 700, 5_000, 300_000]) {
      const sealed = await sealItem(key, 'v1', 'i1', 'x'.repeat(size))
      expect(sealed.v).toBe(SEALED_PADDED_VERSION)
      // The ciphertext is the bucket plus the 16 byte GCM tag.
      expect(buckets).toContain(ctBytes(sealed) - 16)
    }
  })

  it('gives two different lengths in one bucket the same ciphertext length', async () => {
    const { key } = await createVaultKey('correct horse', 'v1', FAST)
    expect(sameBucket(10, 200)).toBe(true)
    const short = await sealItem(key, 'v1', 'i1', 'x'.repeat(10))
    const longer = await sealItem(key, 'v1', 'i2', 'x'.repeat(200))
    expect(ctBytes(short)).toBe(ctBytes(longer))
  })

  it('opens a legacy unpadded row exactly, including one whose length is a bucket size', async () => {
    const { key } = await createVaultKey('correct horse', 'v1', FAST)
    // 252 characters is a plaintext whose padded form would also fill the 256 byte bucket, so a
    // length test could not tell it from a padded row. The version is what decides.
    for (const text of ['short legacy secret', 'y'.repeat(252), 'z'.repeat(256)]) {
      const legacy = await legacyRow(key, 'v1', 'i1', text)
      expect(await openItem(key, 'v1', 'i1', legacy)).toBe(text)
    }
  })

  it('refuses a row whose version was edited, in both directions', async () => {
    const { key } = await createVaultKey('correct horse', 'v1', FAST)
    const padded = await sealItem(key, 'v1', 'i1', 'padded secret')
    expect(await codeOf(openItem(key, 'v1', 'i1', { ...padded, v: 1 }))).toBe('bad_item')

    const legacy = await legacyRow(key, 'v1', 'i1', 'legacy secret')
    expect(await codeOf(openItem(key, 'v1', 'i1', { ...legacy, v: SEALED_PADDED_VERSION }))).toBe(
      'bad_item',
    )
  })

  it('refuses a plaintext too large for one sealed body', async () => {
    const { key } = await createVaultKey('correct horse', 'v1', FAST)
    expect(await codeOf(sealItem(key, 'v1', 'i1', 'x'.repeat(MAX_ITEM_BYTES)))).toBe('too_large')
  })

  it('accepts an item at the size limit and refuses one byte past it', async () => {
    const { key } = await createVaultKey('correct horse', 'v1', FAST)
    const atLimit = MAX_ITEM_BYTES - LENGTH_PREFIX_BYTES
    const sealed = await sealItem(key, 'v1', 'i1', 'x'.repeat(atLimit))
    expect(bucketSizes()).toContain(ctBytes(sealed) - 16)
    expect(ctBytes(sealed) - 16).toBeLessThanOrEqual(MAX_ITEM_BYTES)
    expect(await openItem(key, 'v1', 'i1', sealed)).toHaveLength(atLimit)
    expect(await codeOf(sealItem(key, 'v1', 'i1', 'x'.repeat(atLimit + 1)))).toBe('too_large')
  })

  it('refuses an iteration count above the ceiling and accepts one below it', async () => {
    expect(
      await codeOf(createVaultKey('correct horse', 'v1', { iterations: MAX_ITERATIONS + 1 })),
    ).toBe('bad_params')
    // The ceiling itself is a spec number (ENC-003 / ENC-066 rule 6), written out here so a change
    // to it fails a test and forces the spec conversation rather than sliding through.
    expect(await codeOf(createVaultKey('correct horse', 'v1', { iterations: 2_000_001 }))).toBe(
      'bad_params',
    )
    expect(
      await codeOf(createVaultKey('correct horse', 'v1', { iterations: MIN_ITERATIONS - 1 })),
    ).toBe('bad_params')
    const { wrapped, key } = await createVaultKey('correct horse', 'v1', FAST)
    expect(wrapped.iterations).toBe(FAST.iterations)
    const sealed = await sealItem(key, 'v1', 'i1', 'still fine')
    expect(await openItem(key, 'v1', 'i1', sealed)).toBe('still fine')
  })

  it('splits a body over the 1 MiB part size', () => {
    expect(splitParts(MAX_ITEM_BYTES)).toEqual([MAX_ITEM_BYTES])
    expect(splitParts(MAX_ITEM_BYTES * 2 + 10)).toEqual([MAX_ITEM_BYTES, MAX_ITEM_BYTES, 10])
    expect(splitParts(0)).toEqual([0])
  })
})
