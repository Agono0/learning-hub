import { describe, expect, it } from 'vitest'
import {
  VaultCryptoError,
  createVaultKey,
  openItem,
  rewrapVaultKey,
  sealItem,
  unlockVaultKey,
} from '../src/private-vault'

// Fast iterations keep the suite quick; production uses DEFAULT_PBKDF2_ITERATIONS.
const FAST = { iterations: 10_000 }

async function codeOf(p: Promise<unknown>): Promise<string> {
  try {
    await p
    return 'no error'
  } catch (e) {
    return e instanceof VaultCryptoError ? e.code : String(e)
  }
}

describe('vault key wrap', () => {
  it('unlocks with the right passphrase and opens what it sealed', async () => {
    const { wrapped, key } = await createVaultKey('correct horse', 'v1', FAST)
    const sealed = await sealItem(key, 'v1', 'item-1', 'the secret')
    const again = await unlockVaultKey(wrapped, 'correct horse')
    expect(await openItem(again, 'v1', 'item-1', sealed)).toBe('the secret')
  })

  it('refuses a wrong passphrase at the wrap with one error code', async () => {
    const { wrapped } = await createVaultKey('correct horse', 'v1', FAST)
    expect(await codeOf(unlockVaultKey(wrapped, 'wrong'))).toBe('wrong_passphrase')
  })

  it('treats a tampered wrap like a wrong passphrase', async () => {
    const { wrapped } = await createVaultKey('pw', 'v1', FAST)
    const flipped = {
      ...wrapped,
      wrapped: wrapped.wrapped.replace(/^./, (c) => (c === 'A' ? 'B' : 'A')),
    }
    expect(await codeOf(unlockVaultKey(flipped, 'pw'))).toBe('wrong_passphrase')
  })

  it('refuses a wrap moved to another vault id', async () => {
    const { wrapped } = await createVaultKey('pw', 'v1', FAST)
    expect(await codeOf(unlockVaultKey({ ...wrapped, vaultId: 'v2' }, 'pw'))).toBe(
      'wrong_passphrase',
    )
  })

  it('rejects an empty passphrase and a too low iteration count', async () => {
    expect(await codeOf(createVaultKey('', 'v1', FAST))).toBe('empty_passphrase')
    expect(await codeOf(createVaultKey('pw', 'v1', { iterations: 5 }))).toBe('bad_params')
    const { wrapped } = await createVaultKey('pw', 'v1', FAST)
    expect(await codeOf(unlockVaultKey({ ...wrapped, iterations: 1 }, 'pw'))).toBe('bad_params')
  })

  it('uses a fresh salt, wrap nonce and key for every vault', async () => {
    const a = await createVaultKey('pw', 'v1', FAST)
    const b = await createVaultKey('pw', 'v1', FAST)
    expect(a.wrapped.salt).not.toBe(b.wrapped.salt)
    expect(a.wrapped.iv).not.toBe(b.wrapped.iv)
    expect(a.wrapped.wrapped).not.toBe(b.wrapped.wrapped)
  })

  it('stores no plaintext passphrase or raw key in the wrapped record', async () => {
    const { wrapped } = await createVaultKey('hunter2-passphrase', 'v1', FAST)
    expect(JSON.stringify(wrapped)).not.toContain('hunter2')
    expect(wrapped).toMatchObject({ v: 1, kdf: 'PBKDF2-SHA256', cipher: 'AES-256-GCM' })
  })
})

describe('rewrap on passphrase change', () => {
  it('re-encrypts no item and the old passphrase stops working', async () => {
    const { wrapped, key } = await createVaultKey('old', 'v1', FAST)
    const sealed = await sealItem(key, 'v1', 'i1', 'kept')
    const next = await rewrapVaultKey(wrapped, 'old', 'new', FAST)
    expect(next.salt).not.toBe(wrapped.salt)
    expect(next.vaultId).toBe('v1')
    const k2 = await unlockVaultKey(next, 'new')
    expect(await openItem(k2, 'v1', 'i1', sealed)).toBe('kept')
    expect(await codeOf(unlockVaultKey(next, 'old'))).toBe('wrong_passphrase')
  })

  it('refuses to rewrap with a wrong old passphrase', async () => {
    const { wrapped } = await createVaultKey('old', 'v1', FAST)
    expect(await codeOf(rewrapVaultKey(wrapped, 'nope', 'new', FAST))).toBe('wrong_passphrase')
  })
})

describe('sealed items', () => {
  it('draws a fresh nonce so the same text seals differently', async () => {
    const { key } = await createVaultKey('pw', 'v1', FAST)
    const a = await sealItem(key, 'v1', 'i1', 'same')
    const b = await sealItem(key, 'v1', 'i1', 'same')
    expect(a.iv).not.toBe(b.iv)
    expect(a.ciphertext).not.toBe(b.ciphertext)
  })

  it('binds the item id and the vault id so a moved ciphertext fails', async () => {
    const { key } = await createVaultKey('pw', 'v1', FAST)
    const sealed = await sealItem(key, 'v1', 'i1', 'secret')
    expect(await codeOf(openItem(key, 'v1', 'i2', sealed))).toBe('bad_item')
    expect(await codeOf(openItem(key, 'v2', 'i1', sealed))).toBe('bad_item')
  })

  it('detects a flipped ciphertext byte and an unknown version', async () => {
    const { key } = await createVaultKey('pw', 'v1', FAST)
    const sealed = await sealItem(key, 'v1', 'i1', 'secret')
    const bad = {
      ...sealed,
      ciphertext: sealed.ciphertext.replace(/^./, (c) => (c === 'A' ? 'B' : 'A')),
    }
    expect(await codeOf(openItem(key, 'v1', 'i1', bad))).toBe('bad_item')
    // 2 is the padded version now, so an unknown version has to be something else entirely.
    expect(await codeOf(openItem(key, 'v1', 'i1', { ...sealed, v: 9 as unknown as 1 }))).toBe(
      'bad_item',
    )
  })

  it('round trips unicode and an empty string', async () => {
    const { key } = await createVaultKey('pw', 'v1', FAST)
    for (const text of ['', 'كلمة السر ١٢٣', 'emoji 🔐 and tabs\t']) {
      const sealed = await sealItem(key, 'v1', 'i', text)
      expect(await openItem(key, 'v1', 'i', sealed)).toBe(text)
    }
  })

  it('does not put the plaintext in the sealed record', async () => {
    const { key } = await createVaultKey('pw', 'v1', FAST)
    const sealed = await sealItem(key, 'v1', 'i1', 'plainly-visible-text')
    expect(JSON.stringify(sealed)).not.toContain('plainly')
  })
})
