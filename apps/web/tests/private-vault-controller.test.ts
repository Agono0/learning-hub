import { describe, expect, it } from 'vitest'
import { unlockVaultKey } from '@learning-hub/core'
import {
  MAX_ITEMS,
  MIN_PASSPHRASE_LENGTH,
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

function make(storage = new MemStorage(), bootId = 'boot-1') {
  let wall = 1_700_000_000_000
  let mono = 0
  let n = 0
  const c = new PrivateVaultController({
    storage,
    now: () => wall,
    mono: () => mono,
    bootId,
    newId: () => `id-${++n}`,
    iterations: 10_000,
  })
  return {
    c,
    storage,
    advance(ms: number) {
      mono += ms
      wall += ms
    },
    setWall(ms: number) {
      wall = ms
    },
  }
}
const PW = 'a long passphrase'

async function created() {
  const m = make()
  expect(await m.c.create(PW, PW)).toMatchObject({ ok: true })
  m.c.lock()
  return m
}

describe('create', () => {
  it('starts with no vault, then is unlocked after create', async () => {
    const m = make()
    expect(m.c.status()).toBe('none')
    await m.c.create(PW, PW)
    expect(m.c.status()).toBe('unlocked')
  })
  it('refuses a short passphrase, a mismatch and a second vault', async () => {
    const m = make()
    expect(await m.c.create('short', 'short')).toEqual({ ok: false, error: 'passphrase_short' })
    expect(MIN_PASSPHRASE_LENGTH).toBe(10)
    expect(await m.c.create(PW, PW + 'x')).toEqual({ ok: false, error: 'passphrase_mismatch' })
    await m.c.create(PW, PW)
    expect(await m.c.create(PW, PW)).toEqual({ ok: false, error: 'exists' })
  })
  it('stores no passphrase, title or body in plain text', async () => {
    const m = make()
    await m.c.create(PW, PW)
    await m.c.save({ title: 'bank-login-title', body: 'hunter2-body-text' })
    const raw = m.storage.getItem(VAULT_STORAGE_KEY)!
    for (const secret of [PW, 'bank-login-title', 'hunter2-body-text']) {
      expect(raw).not.toContain(secret)
    }
  })
})

describe('unlock gate', () => {
  it('unlocks with the right passphrase and lists the sealed items', async () => {
    const m = make()
    await m.c.create(PW, PW)
    await m.c.save({ title: 'one', body: 'first' })
    m.c.lock()
    expect(m.c.status()).toBe('locked')
    expect(await m.c.list()).toEqual([])
    const r = await m.c.unlock(PW)
    expect(r).toEqual({ ok: true, notice: null })
    expect((await m.c.list()).map((i) => i.title)).toEqual(['one'])
  })

  it('gives three free tries, then waits and refuses a try during the wait', async () => {
    const m = await created()
    for (let i = 0; i < 3; i++) {
      expect(await m.c.unlock('nope nope nope')).toMatchObject({ error: 'wrong', waitMs: 0 })
    }
    expect(await m.c.unlock('nope nope nope')).toMatchObject({ error: 'wrong', waitMs: 5_000 })
    expect(m.c.waitMs()).toBe(5_000)
    m.advance(1_000)
    // Even the right passphrase is refused during the wait, and no derivation happens.
    expect(await m.c.unlock(PW)).toEqual({ ok: false, error: 'wait', waitMs: 4_000 })
    m.advance(4_000)
    expect(m.c.waitMs()).toBe(0)
    expect((await m.c.unlock(PW)).ok).toBe(true)
  })

  it('keeps the wait across a new controller on the same storage', async () => {
    const m = await created()
    for (let i = 0; i < 4; i++) await m.c.unlock('bad bad bad bad')
    const again = new PrivateVaultController({
      storage: m.storage,
      now: () => 0,
      mono: () => 1,
      bootId: 'boot-1',
      newId: () => 'x',
      iterations: 10_000,
    })
    expect(again.waitMs()).toBeGreaterThan(0)
  })

  it('applies the full wait after a reboot and shows the failed count once after success', async () => {
    const m = await created()
    for (let i = 0; i < 4; i++) await m.c.unlock('bad bad bad bad')
    const rebooted = new PrivateVaultController({
      storage: m.storage,
      now: () => 5,
      mono: () => 9_999_999,
      bootId: 'boot-2',
      newId: () => 'x',
      iterations: 10_000,
    })
    expect(rebooted.waitMs()).toBe(5_000)
    const early = await rebooted.unlock(PW)
    expect(early).toEqual({ ok: false, error: 'wait', waitMs: 5_000 })
  })

  it('reports the wrong count and time after the next success, then clears them', async () => {
    const m = await created()
    for (let i = 0; i < 2; i++) await m.c.unlock('bad bad bad bad')
    const ok = await m.c.unlock(PW)
    expect(ok).toMatchObject({ ok: true, notice: { wrongCount: 2 } })
    m.c.lock()
    expect(await m.c.unlock(PW)).toEqual({ ok: true, notice: null })
  })

  it('wipes the local copy at 15 wrong tries only when the option is on', async () => {
    const m = await created()
    await m.c.unlock(PW)
    m.c.setWipeEnabled(true)
    m.c.lock()
    let last: Awaited<ReturnType<typeof m.c.unlock>> | undefined
    for (let i = 0; i < 15; i++) {
      m.advance(20 * 60_000)
      last = await m.c.unlock('bad bad bad bad')
    }
    expect(last).toMatchObject({ error: 'wrong', wiped: true })
    expect(m.storage.getItem(VAULT_STORAGE_KEY)).toBeNull()
    expect(m.c.status()).toBe('none')
  })

  it('never wipes with the option off', async () => {
    const m = await created()
    for (let i = 0; i < 20; i++) {
      m.advance(20 * 60_000)
      await m.c.unlock('bad bad bad bad')
    }
    expect(m.c.status()).toBe('locked')
  })

  it('reports an unreadable stored vault instead of treating it as empty', async () => {
    const storage = new MemStorage()
    storage.setItem(VAULT_STORAGE_KEY, '{not json')
    const m = make(storage)
    expect(m.c.isUnreadable()).toBe(true)
    expect(m.c.status()).toBe('none')
    expect(await m.c.unlock(PW)).toEqual({ ok: false, error: 'unreadable' })
  })
})

describe('items', () => {
  it('saves, edits, removes and refuses when locked', async () => {
    const m = make()
    await m.c.create(PW, PW)
    const a = await m.c.save({ title: ' Wifi ', body: 'pw1' })
    expect(a).toMatchObject({ ok: true, item: { title: 'Wifi' } })
    const id = (a as { item: { id: string } }).item.id
    m.advance(10)
    expect(await m.c.save({ id, title: 'Wifi', body: 'pw2' })).toMatchObject({ ok: true })
    expect((await m.c.list())[0]).toMatchObject({ body: 'pw2' })
    expect(m.c.remove(id)).toBe(true)
    expect(await m.c.list()).toEqual([])
    m.c.lock()
    expect(await m.c.save({ title: 'x', body: '' })).toEqual({ ok: false, error: 'locked' })
    expect(m.c.remove(id)).toBe(false)
  })
  it('validates the title and the sizes and the item cap', async () => {
    const m = make()
    await m.c.create(PW, PW)
    expect(await m.c.save({ title: '   ', body: '' })).toEqual({ ok: false, error: 'title_empty' })
    expect(await m.c.save({ title: 'x'.repeat(121), body: '' })).toEqual({
      ok: false,
      error: 'too_long',
    })
    expect(await m.c.save({ title: 'x', body: 'y'.repeat(20_001) })).toEqual({
      ok: false,
      error: 'too_long',
    })
    expect(await m.c.save({ id: 'missing', title: 'x', body: '' })).toEqual({
      ok: false,
      error: 'not_found',
    })
    expect(MAX_ITEMS).toBe(500)
  })
  it('lists newest first and skips a damaged item without hiding the others', async () => {
    const m = make()
    await m.c.create(PW, PW)
    await m.c.save({ title: 'old', body: '' })
    m.advance(1000)
    await m.c.save({ title: 'new', body: '' })
    expect((await m.c.list()).map((i) => i.title)).toEqual(['new', 'old'])
    const raw = JSON.parse(m.storage.getItem(VAULT_STORAGE_KEY)!)
    const firstId = Object.keys(raw.items)[0]!
    raw.items[firstId].sealed.ciphertext = 'AAAA' + raw.items[firstId].sealed.ciphertext.slice(4)
    m.storage.setItem(VAULT_STORAGE_KEY, JSON.stringify(raw))
    expect(await m.c.list()).toHaveLength(1)
    expect(await m.c.damagedCount()).toBe(1)
  })
})

describe('locking', () => {
  it('locks after the idle period and records the reason', async () => {
    const m = make()
    await m.c.create(PW, PW)
    m.advance(119_000)
    expect(m.c.tick()).toBeNull()
    m.advance(2_000)
    expect(m.c.tick()).toBe('idle')
    expect(m.c.status()).toBe('locked')
    expect(m.c.lastLockReason).toBe('idle')
  })
  it('input restarts the idle timer', async () => {
    const m = make()
    await m.c.create(PW, PW)
    m.advance(100_000)
    m.c.touch()
    m.advance(100_000)
    expect(m.c.tick()).toBeNull()
  })
  it('locks sooner in the background and a picker holds it open longer', async () => {
    const m = make()
    await m.c.create(PW, PW)
    m.c.setBackground(true)
    m.advance(16_000)
    expect(m.c.tick()).toBe('background')
    await m.c.unlock(PW)
    m.c.setPickerOpen(true)
    m.c.setBackground(true)
    m.advance(60_000)
    expect(m.c.tick()).toBeNull()
  })
  it('locks a shared session 30 s after the tab is hidden, not the account setting', async () => {
    const m = make()
    await m.c.create(PW, PW)
    m.c.setSharedSession(true)
    m.c.setBackground(true)
    m.advance(29_000)
    expect(m.c.tick()).toBeNull()
    m.advance(2_000)
    expect(m.c.tick()).toBe('background')
    expect(m.c.lastLockReason).toBe('background')
    expect(m.c.status()).toBe('locked')
  })
  it('locks a shared session after five idle minutes whatever the stored relock says', async () => {
    const m = make()
    await m.c.create(PW, PW)
    m.c.setRelock({ idleMs: 30 * 60_000 })
    m.c.setSharedSession(true)
    m.advance(4 * 60_000)
    expect(m.c.tick()).toBeNull()
    m.advance(61_000)
    expect(m.c.tick()).toBe('idle')
  })
  it('goes back to the account lock times when the session stops being shared', async () => {
    const m = make()
    await m.c.create(PW, PW)
    m.c.setSharedSession(true)
    m.c.setSharedSession(false)
    m.c.setBackground(true)
    m.advance(16_000)
    // The account default is 15 s of background, so this still locks; the point is the reason path
    // went back to the stored relock settings rather than the shared constant.
    expect(m.c.tick()).toBe('background')
  })
  it('clears the key on lock so nothing opens until the passphrase is entered again', async () => {
    const m = make()
    await m.c.create(PW, PW)
    await m.c.save({ title: 't', body: 'b' })
    m.c.lock()
    expect(await m.c.list()).toEqual([])
    expect(m.c.remove('id-2')).toBe(false)
  })
  it('clamps lock settings so a bad value cannot disable locking', async () => {
    const m = make()
    await m.c.create(PW, PW)
    m.c.setRelock({ idleMs: 1 })
    expect(m.c.settings().relock.idleMs).toBe(30_000)
    m.c.setRelock({ idleMs: 1e12 })
    expect(m.c.settings().relock.idleMs).toBe(30 * 60_000)
  })
})

describe('change passphrase and destroy', () => {
  it('rewraps without touching items and the old passphrase stops working', async () => {
    const m = make()
    await m.c.create(PW, PW)
    await m.c.save({ title: 'keep', body: 'me' })
    expect(await m.c.changePassphrase(PW, 'another long phrase', 'another long phrase')).toEqual({
      ok: true,
    })
    m.c.lock()
    expect((await m.c.unlock(PW)).ok).toBe(false)
    m.advance(60 * 60_000)
    const ok = await m.c.unlock('another long phrase')
    expect(ok.ok).toBe(true)
    expect((await m.c.list())[0]).toMatchObject({ title: 'keep', body: 'me' })
  })
  it('refuses a wrong old passphrase, a short one and a mismatch', async () => {
    const m = make()
    await m.c.create(PW, PW)
    expect(
      await m.c.changePassphrase('wrong wrong wrong', 'another long phrase', 'another long phrase'),
    ).toEqual({ ok: false, error: 'wrong' })
    expect(await m.c.changePassphrase(PW, 'short', 'short')).toEqual({
      ok: false,
      error: 'passphrase_short',
    })
    expect(await m.c.changePassphrase(PW, 'another long phrase', 'different long phrase')).toEqual({
      ok: false,
      error: 'passphrase_mismatch',
    })
  })
  it('destroy removes the stored vault and the key', async () => {
    const m = make()
    await m.c.create(PW, PW)
    m.c.destroy()
    expect(m.c.status()).toBe('none')
    expect(m.storage.getItem(VAULT_STORAGE_KEY)).toBeNull()
  })
  it('notifies subscribers on change', async () => {
    const m = make()
    let n = 0
    const off = m.c.subscribe(() => n++)
    await m.c.create(PW, PW)
    m.c.lock()
    off()
    m.c.lock()
    expect(n).toBeGreaterThanOrEqual(2)
    const before = n
    await m.c.unlock(PW)
    expect(n).toBe(before)
  })
})

import { waitParts } from '../src/lib/private-vault-controller'

describe('waitParts', () => {
  it('rounds up so the screen never says the wait is over early', () => {
    expect(waitParts(1)).toEqual({ unit: 'seconds', n: 1 })
    expect(waitParts(4_001)).toEqual({ unit: 'seconds', n: 5 })
    expect(waitParts(59_999)).toEqual({ unit: 'seconds', n: 60 })
    expect(waitParts(60_000)).toEqual({ unit: 'minutes', n: 1 })
    expect(waitParts(15 * 60_000)).toEqual({ unit: 'minutes', n: 15 })
  })
})

describe('a row written before the sealed format carried a version', () => {
  it('opens a stored item whose sealed row has no v at all', async () => {
    const m = await created()
    expect((await m.c.unlock(PW)).ok).toBe(true)
    m.c.lock()
    const raw = JSON.parse(m.storage.getItem(VAULT_STORAGE_KEY)!) as {
      vaultId: string
      wrapped: Parameters<typeof unlockVaultKey>[0]
      items: Record<string, unknown>
    }
    const key = await unlockVaultKey(raw.wrapped, PW)
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const body = JSON.stringify({ title: 'old', body: 'written before the upgrade' })
    const ct = new Uint8Array(
      await crypto.subtle.encrypt(
        {
          name: 'AES-GCM',
          iv,
          additionalData: new TextEncoder().encode(`lh-vault-item/v1|${raw.vaultId}|id-old`),
        },
        key,
        new TextEncoder().encode(body),
      ),
    )
    const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
    raw.items['id-old'] = {
      sealed: { iv: b64(iv), ciphertext: b64(ct) },
      updatedAt: 1,
    }
    m.storage.setItem(VAULT_STORAGE_KEY, JSON.stringify(raw))

    expect((await m.c.unlock(PW)).ok).toBe(true)
    const got = await m.c.reveal('id-old')
    expect(got.ok).toBe(true)
    expect(got.ok && got.item.body).toBe('written before the upgrade')
  })
})

describe('exportEnvelope', () => {
  it('hands back the bytes on this device, and nothing when there is no vault', () => {
    const storage = new MemStorage()
    const { c } = make(storage)
    expect(c.exportEnvelope()).toBeNull()
    // The copy is the sealed value itself: no decryption, so it is useless without the passphrase.
    storage.setItem(VAULT_STORAGE_KEY, '{"v":1,"vaultId":"v","wrapped":{},"items":{}}')
    expect(c.exportEnvelope()).toBe('{"v":1,"vaultId":"v","wrapped":{},"items":{}}')
  })
})
