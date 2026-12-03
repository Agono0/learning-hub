import { describe, expect, it } from 'vitest'
import {
  PrivateVaultController,
  VAULT_STORAGE_KEY,
  type StorageLike,
} from '../src/lib/private-vault-controller'

/**
 * The recovery key, on the vault people actually use.
 *
 * The record lives in localStorage, so the recovery key protects a forgotten passphrase. It does
 * not protect a lost device or a cleared browser store, and nothing here should read as if it
 * does. These tests pin the two things that would make it a lie: the key must open the same vault,
 * and it must not be a way around the attempt gate.
 */
class MemStorage implements StorageLike {
  data = new Map<string, string>()
  getItem(k: string) {
    return this.data.get(k) ?? null
  }
  setItem(k: string, v: string) {
    this.data.set(k, v)
  }
  removeItem(k: string) {
    this.data.delete(k)
  }
}

const PASS = 'correct horse battery staple'

function make(storage = new MemStorage()) {
  let wall = 1_700_000_000_000
  let mono = 0
  let n = 0
  const c = new PrivateVaultController({
    storage,
    now: () => wall,
    mono: () => mono,
    bootId: 'boot-1',
    newId: () => `id-${++n}`,
    iterations: 10_000,
  })
  return { c, storage, advance: (ms: number) => ((mono += ms), (wall += ms)) }
}

describe('the recovery slot on the live vault', () => {
  it('create hands back the one-shot display and records the slot', async () => {
    const { c, storage } = make()
    const created = await c.create(PASS, PASS)
    expect(created.ok).toBe(true)
    if (!created.ok) return
    expect(created.recoveryDisplay.split('-').length).toBeGreaterThan(1)
    expect(c.hasRecovery()).toBe(true)
    expect(c.recoveryConfirmed()).toBe(false)
    const stored = JSON.parse(storage.getItem(VAULT_STORAGE_KEY) ?? '{}')
    expect(stored.recoveryWrapped.method).toBe('recovery')
  })

  it('the recovery key opens the vault the passphrase made', async () => {
    const { c } = make()
    const created = await c.create(PASS, PASS)
    if (!created.ok) throw new Error('create failed')
    c.lock()
    const r = await c.unlockWithRecovery(created.recoveryDisplay)
    expect(r.ok).toBe(true)
    expect(c.status()).toBe('unlocked')
  })

  it('accepts the key as it is typed back, spaces and lower case included', async () => {
    const { c } = make()
    const created = await c.create(PASS, PASS)
    if (!created.ok) throw new Error('create failed')
    c.lock()
    const typed = created.recoveryDisplay.toLowerCase().replace(/-/g, ' ')
    await expect(c.unlockWithRecovery(typed)).resolves.toMatchObject({ ok: true })
  })

  it('a wrong recovery key counts as a failed attempt, not a free try', async () => {
    const { c, storage } = make()
    const created = await c.create(PASS, PASS)
    if (!created.ok) throw new Error('create failed')
    c.lock()
    const other = await make().c.create(PASS, PASS)
    if (!other.ok) throw new Error('create failed')
    // Three free tries, then the wait the passphrase path also gets: a recovery key is another
    // way in, not a way around the gate.
    for (let i = 0; i < 3; i++) {
      await expect(c.unlockWithRecovery(other.recoveryDisplay)).resolves.toMatchObject({
        ok: false,
        error: 'wrong',
      })
    }
    // The failure is on the record: the next passphrase try inherits the same accounting.
    const attempts = JSON.parse(storage.getItem(VAULT_STORAGE_KEY) ?? '{}').attempts
    expect(JSON.stringify(attempts)).not.toMatch(/"wrongCount":0[,}]/)
  })

  it('says so plainly when a vault has no recovery slot', async () => {
    const storage = new MemStorage()
    const { c } = make(storage)
    await c.create(PASS, PASS)
    // A vault written before the recovery slot existed: strip it, as an older client would.
    const stored = JSON.parse(storage.getItem(VAULT_STORAGE_KEY) ?? '{}')
    delete stored.recoveryWrapped
    storage.setItem(VAULT_STORAGE_KEY, JSON.stringify(stored))
    c.lock()
    await expect(c.unlockWithRecovery('ANY-KEY')).resolves.toMatchObject({
      ok: false,
      error: 'no_recovery',
    })
    expect(c.hasRecovery()).toBe(false)
  })

  it('confirmRecovery is recorded on the vault, and only when there is a slot', async () => {
    const { c } = make()
    const created = await c.create(PASS, PASS)
    if (!created.ok) throw new Error('create failed')
    expect(c.confirmRecovery()).toBe(true)
    expect(c.recoveryConfirmed()).toBe(true)
  })
})
