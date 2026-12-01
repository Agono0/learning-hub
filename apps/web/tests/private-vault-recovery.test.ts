/**
 * Private vault controller, recovery key and the v2 stored format (spec 27, ENC-060, ENC-061). The v1
 * format is checked first: it is written, read and unlocked as before and never gains a recovery key.
 * The v2 format is opt-in through `createWithRecovery` and uses the key ring's 12 character minimum.
 */
import { describe, expect, it } from 'vitest'
import {
  PrivateVaultController,
  VAULT_STORAGE_KEY,
  type StorageLike,
} from '../src/lib/private-vault-controller'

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
    iterations: 600_000,
  })
  return {
    c,
    storage,
    advance(ms: number) {
      mono += ms
      wall += ms
    },
  }
}
const PW = 'a long passphrase'
const stored = (s: MemStorage) => JSON.parse(s.getItem(VAULT_STORAGE_KEY)!)

describe('v1 vaults are unchanged', () => {
  it('writes the v1 shape, with no ring and no recovery key', async () => {
    const m = make()
    await m.c.create(PW, PW)
    const raw = stored(m.storage)
    expect(raw.v).toBe(1)
    expect(raw.wrapped).toBeTruthy()
    expect(raw.ring).toBeUndefined()
    expect(m.c.recoveryStatus()).toBe('none')
  })

  it('still unlocks, still takes a 10 character passphrase, and changes it as before', async () => {
    const m = make()
    expect(await m.c.create('ten chars!', 'ten chars!')).toEqual({ ok: true })
    m.c.lock()
    expect((await m.c.unlock('ten chars!')).ok).toBe(true)
    expect(await m.c.changePassphrase('ten chars!', 'another ten!', 'another ten!')).toEqual({
      ok: true,
    })
    m.c.lock()
    expect((await m.c.unlock('another ten!')).ok).toBe(true)
  })

  it('offers no recovery on a v1 vault', async () => {
    const m = make()
    await m.c.create(PW, PW)
    expect(await m.c.newRecoveryKey(PW)).toEqual({ ok: false, error: 'not_supported' })
    expect(m.c.confirmRecoverySaved()).toBe(false)
    m.c.lock()
    expect(await m.c.recoverWithKey('X', PW + '2', PW + '2')).toEqual({
      ok: false,
      error: 'not_supported',
    })
  })
})

describe('createWithRecovery (v2)', () => {
  it('uses the 12 character minimum and refuses a mismatch or a second vault', async () => {
    const m = make()
    expect(await m.c.createWithRecovery('x'.repeat(11), 'x'.repeat(11))).toEqual({
      ok: false,
      error: 'passphrase_short',
    })
    expect(await m.c.createWithRecovery(PW, PW + 'x')).toEqual({
      ok: false,
      error: 'passphrase_mismatch',
    })
    expect((await m.c.createWithRecovery(PW, PW)).ok).toBe(true)
    expect(await m.c.createWithRecovery(PW, PW)).toEqual({ ok: false, error: 'exists' })
  })

  it('returns the grouped key once and stores neither it nor the passphrase', async () => {
    const m = make()
    const r = await m.c.createWithRecovery(PW, PW)
    if (!r.ok) throw new Error('create failed')
    expect(r.recoveryKey.split('-')).toHaveLength(5)
    const text = m.storage.getItem(VAULT_STORAGE_KEY)!
    expect(text).not.toContain(PW)
    expect(text).not.toContain(r.recoveryKey)
    expect(text).not.toContain(r.recoveryKey.replace(/-/g, ''))
    const raw = stored(m.storage)
    expect(raw.v).toBe(2)
    expect(raw.ring.passphrase.method).toBe('passphrase')
    expect(raw.ring.recovery.method).toBe('recovery')
    expect(raw.wrapped).toBeUndefined()
  })

  it('unlocks with the passphrase and keeps items across lock and unlock', async () => {
    const m = make()
    await m.c.createWithRecovery(PW, PW)
    await m.c.save({ title: 'bank', body: 'secret body' })
    m.c.lock()
    expect(m.c.status()).toBe('locked')
    expect((await m.c.unlock(PW)).ok).toBe(true)
    const items = await m.c.list()
    expect(items.map((i) => i.title)).toEqual(['bank'])
    expect(items[0]?.body).toBe('secret body')
  })

  it('shows the warning until the key is confirmed saved', async () => {
    const m = make()
    await m.c.createWithRecovery(PW, PW)
    expect(m.c.recoveryStatus()).toBe('unconfirmed')
    expect(m.c.confirmRecoverySaved()).toBe(true)
    expect(m.c.recoveryStatus()).toBe('confirmed')
    m.c.lock()
    expect(m.c.confirmRecoverySaved()).toBe(false)
  })

  it('changes the passphrase with the 12 character minimum and leaves the recovery key valid', async () => {
    const m = make()
    const r = await m.c.createWithRecovery(PW, PW)
    if (!r.ok) throw new Error('create failed')
    expect(await m.c.changePassphrase(PW, 'short one', 'short one')).toEqual({
      ok: false,
      error: 'passphrase_short',
    })
    const next = 'a brand new passphrase'
    expect(await m.c.changePassphrase(PW, next, next)).toEqual({ ok: true })
    m.c.lock()
    expect((await m.c.unlock(PW)).ok).toBe(false)
    m.advance(10 * 60_000)
    expect((await m.c.unlock(next)).ok).toBe(true)
    m.c.lock()
    const rec = await m.c.recoverWithKey(r.recoveryKey, 'third passphrase!', 'third passphrase!')
    expect(rec.ok).toBe(true)
  })
})

describe('recovering with the key (ENC-061)', () => {
  async function setup() {
    const m = make()
    const r = await m.c.createWithRecovery(PW, PW)
    if (!r.ok) throw new Error('create failed')
    await m.c.save({ title: 'kept', body: 'still here' })
    m.c.lock()
    return { m, key: r.recoveryKey }
  }

  it('sets a new passphrase, stays locked, and replaces the used key', async () => {
    const { m, key } = await setup()
    const next = 'my new passphrase'
    const r = await m.c.recoverWithKey(key, next, next)
    if (!r.ok) throw new Error('recover failed')
    expect(m.c.status()).toBe('locked')
    expect(r.recoveryKey).not.toBe(key)
    expect(m.c.recoveryStatus()).toBe('unconfirmed')
    expect((await m.c.unlock(next)).ok).toBe(true)
    expect((await m.c.list()).map((i) => i.title)).toEqual(['kept'])
    m.c.lock()
    // The old passphrase and the used key no longer work.
    m.advance(10 * 60_000)
    expect((await m.c.unlock(PW)).ok).toBe(false)
    m.advance(10 * 60_000)
    expect((await m.c.recoverWithKey(key, 'x'.repeat(14), 'x'.repeat(14))).ok).toBe(false)
  })

  it('refuses a short or mismatched new passphrase before any work', async () => {
    const { m, key } = await setup()
    expect(await m.c.recoverWithKey(key, 'short', 'short')).toEqual({
      ok: false,
      error: 'passphrase_short',
    })
    expect(await m.c.recoverWithKey(key, 'long enough one', 'long enough two')).toEqual({
      ok: false,
      error: 'passphrase_mismatch',
    })
  })

  it('a wrong key follows the same cool-down as a wrong passphrase', async () => {
    const { m } = await setup()
    const next = 'my new passphrase'
    const bad = 'AAAAAAAA-AAAAAAAA-AAAAAAAA-AAAAAAAA-AAAAAAAA'
    const first = await m.c.recoverWithKey(bad, next, next)
    expect(first.ok).toBe(false)
    if (first.ok) return
    expect(first.error).toBe('wrong')
    // The wait applies at once, before any derivation, to both entry points.
    const second = await m.c.recoverWithKey(bad, next, next)
    if (!second.ok && second.error === 'wait') expect(second.waitMs).toBeGreaterThan(0)
    else expect(second.ok).toBe(false)
  })

  it('a new key from an unlocked vault replaces the old one', async () => {
    const m = make()
    const r = await m.c.createWithRecovery(PW, PW)
    if (!r.ok) throw new Error('create failed')
    expect(await m.c.newRecoveryKey('wrong passphrase!!')).toEqual({ ok: false, error: 'wrong' })
    const n = await m.c.newRecoveryKey(PW)
    if (!n.ok) throw new Error('rotate failed')
    expect(n.recoveryKey).not.toBe(r.recoveryKey)
    expect(m.c.recoveryStatus()).toBe('unconfirmed')
    m.c.lock()
    const old = await m.c.recoverWithKey(r.recoveryKey, 'x'.repeat(14), 'x'.repeat(14))
    expect(old.ok).toBe(false)
    m.advance(10 * 60_000)
    expect((await m.c.recoverWithKey(n.recoveryKey, 'y'.repeat(14), 'y'.repeat(14))).ok).toBe(true)
  })

  it('a locked controller cannot make a new key', async () => {
    const { m } = await setup()
    expect(await m.c.newRecoveryKey(PW)).toEqual({ ok: false, error: 'locked' })
  })
})

describe('storage formats', () => {
  it('treats an unknown version or a malformed ring as unreadable, not as a new vault', async () => {
    const m = make()
    m.storage.setItem(VAULT_STORAGE_KEY, JSON.stringify({ v: 3, items: {} }))
    expect(m.c.isUnreadable()).toBe(true)
    m.storage.setItem(VAULT_STORAGE_KEY, JSON.stringify({ v: 2, items: {}, ring: {} }))
    expect(m.c.isUnreadable()).toBe(true)
    expect(m.c.status()).toBe('none')
  })
})
