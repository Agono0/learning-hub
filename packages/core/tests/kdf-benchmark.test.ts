import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PBKDF2_ITERATIONS,
  decryptSyncPayload,
  encryptSyncPayload,
} from '../src/sync-crypto'

describe('ENC-018 key derivation and its upgrade path', () => {
  it('rule 1: the sync default is PBKDF2-HMAC-SHA256 at 210,000 iterations', () => {
    expect(DEFAULT_PBKDF2_ITERATIONS).toBe(210_000)
  })

  it('rule 2: the parameters travel with the record, so an old record stays openable', async () => {
    const payload = JSON.stringify({ deck: 'arabic-verbs', cards: 120 })
    const envelope = await encryptSyncPayload(payload, 'correct horse battery staple', {
      iterations: 10_000,
    })
    expect(envelope.kdf).toBe('PBKDF2-SHA256')
    expect(envelope.iterations).toBe(10_000)
    // The default is 210,000 and this record says 10,000: it opens from its own parameters.
    expect(await decryptSyncPayload(envelope, 'correct horse battery staple')).toBe(payload)
  })

  it('rule 6: the derivation time is recorded so a default change is visible', async () => {
    const payload = JSON.stringify({ note: 'benchmark' })
    const started = Date.now()
    const envelope = await encryptSyncPayload(payload, 'benchmark passphrase')
    const elapsedMs = Date.now() - started
    expect(envelope.iterations).toBe(DEFAULT_PBKDF2_ITERATIONS)
    // A loose ceiling, not a performance target: it fails only if derivation becomes pathological.
    expect(elapsedMs).toBeLessThan(10_000)
    expect(await decryptSyncPayload(envelope, 'benchmark passphrase')).toBe(payload)
  })

  it('rule 3: a wrong passphrase does not open the record', async () => {
    const envelope = await encryptSyncPayload('{"a":1}', 'right passphrase', { iterations: 10_000 })
    await expect(decryptSyncPayload(envelope, 'wrong passphrase')).rejects.toThrow()
  })
})
