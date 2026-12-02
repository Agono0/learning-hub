/**
 * The recovery key (spec 27 ENC-060): a vault is made with two wrappings of the same data key, the
 * recovery key is shown once at creation, and it opens the vault when the passphrase is gone.
 */
import { describe, expect, it } from 'vitest'
import { normalizeRecoveryInput } from '@learning-hub/core/private-vault/recovery-key'
import { createVaultKey } from '@learning-hub/core/private-vault/vault-key'
import { initialAttemptState } from '@learning-hub/core/private-vault/unlock-attempts'
import { DEFAULT_RELOCK } from '@learning-hub/core/private-vault/relock'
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

const PASSPHRASE = 'correct horse battery'

function make(storage = new MemStorage()) {
  let n = 0
  const c = new PrivateVaultController({
    storage,
    now: () => 1_700_000_000_000,
    mono: () => 0,
    bootId: 'boot-1',
    newId: () => `id-${++n}`,
    iterations: 10_000,
  })
  return { c, storage }
}

describe('creating a vault with a recovery key', () => {
  it('returns the recovery key once, in five groups of eight', async () => {
    const { c } = make()
    const made = await c.create(PASSPHRASE, PASSPHRASE)
    const display = c.recoveryDisplay() ?? ''
    expect(made.ok).toBe(true)
    if (!made.ok) return
    expect(display).toMatch(/^[0-9A-Z]{8}(-[0-9A-Z]{8}){4}$/)
  })

  it('does not store the recovery key itself anywhere', async () => {
    const { c, storage } = make()
    const made = await c.create(PASSPHRASE, PASSPHRASE)
    const display = c.recoveryDisplay() ?? ''
    if (!made.ok || !display) throw new Error('expected a key')
    const flat = normalizeRecoveryInput(display)
    const atRest = storage.getItem(VAULT_STORAGE_KEY) ?? ''
    expect(atRest).not.toContain(flat)
    expect(atRest).toContain('"recovery"')
  })

  it('records the confirmation only when the person says they wrote it down', async () => {
    const { c } = make()
    await c.create(PASSPHRASE, PASSPHRASE)
    expect(c.recoveryState()).toBe('unconfirmed')
    expect(c.confirmRecovery()).toBe(true)
    expect(c.recoveryState()).toBe('confirmed')
  })
})

describe('opening a vault with the recovery key', () => {
  it('opens the vault after a lock, and the items come back', async () => {
    const { c } = make()
    const made = await c.create(PASSPHRASE, PASSPHRASE)
    const display = c.recoveryDisplay() ?? ''
    if (!made.ok || !display) throw new Error('expected a key')
    await c.save({ title: 'Wifi', body: 'the guest network' })
    c.lock('manual')

    const opened = await c.unlockWithRecoveryKey(display)
    expect(opened).toEqual({ ok: true, notice: null })
    const items = await c.list()
    expect(items.map((i) => i.title)).toEqual(['Wifi'])
  })

  it('accepts the key with the look-alike letters and the dashes the person retypes', async () => {
    const { c } = make()
    const made = await c.create(PASSPHRASE, PASSPHRASE)
    const display = c.recoveryDisplay() ?? ''
    if (!made.ok || !display) throw new Error('expected a key')
    c.lock('manual')
    const typed = display.toLowerCase().replace(/-/g, ' ')
    const opened = await c.unlockWithRecoveryKey(typed)
    expect(opened.ok).toBe(true)
  })

  it('refuses a wrong key and stays locked', async () => {
    const { c } = make()
    const made = await c.create(PASSPHRASE, PASSPHRASE)
    const display = c.recoveryDisplay() ?? ''
    if (!made.ok || !display) throw new Error('expected a key')
    c.lock('manual')
    const wrong = display.replace(/.$/, (ch) => (ch === '0' ? '1' : '0'))
    const refused = await c.unlockWithRecoveryKey(wrong)
    expect(refused.ok).toBe(false)
    expect(c.status()).toBe('locked')
  })

  it('says so plainly when the vault was made before recovery keys existed', async () => {
    const { c, storage } = make()
    await c.create(PASSPHRASE, PASSPHRASE)
    const stored = JSON.parse(storage.getItem(VAULT_STORAGE_KEY) ?? '{}')
    delete stored.recovery
    storage.setItem(VAULT_STORAGE_KEY, JSON.stringify(stored))
    const { c: fresh } = make(storage)
    expect(fresh.recoveryState()).toBe('none')
    expect((await fresh.unlockWithRecoveryKey('anything')).ok).toBe(false)
  })
})

describe('a vault made before recovery keys existed', () => {
  /** The shape that is already on disk: one wrapped key, no recovery slot. */
  async function legacyStorage() {
    const storage = new MemStorage()
    const { wrapped } = await createVaultKey(PASSPHRASE, 'legacy-vault-1', { iterations: 10_000 })
    storage.setItem(
      VAULT_STORAGE_KEY,
      JSON.stringify({
        v: 1,
        vaultId: 'legacy-vault-1',
        wrapped,
        items: {},
        attempts: initialAttemptState('boot-1'),
        relock: DEFAULT_RELOCK,
        wipeEnabled: false,
      }),
    )
    return storage
  }

  it('still opens with its passphrase and reports no recovery key', async () => {
    const { c } = make(await legacyStorage())
    expect(c.recoveryState()).toBe('none')
    expect(await c.unlock(PASSPHRASE)).toEqual({ ok: true, notice: null })
    expect(c.status()).toBe('unlocked')
  })

  it('still changes its passphrase, and the old one stops working', async () => {
    const storage = await legacyStorage()
    const { c } = make(storage)
    await c.unlock(PASSPHRASE)
    expect(
      await c.changePassphrase(PASSPHRASE, 'a much longer phrase', 'a much longer phrase'),
    ).toEqual({
      ok: true,
    })
    const { c: fresh } = make(storage)
    expect((await fresh.unlock(PASSPHRASE)).ok).toBe(false)
    expect((await fresh.unlock('a much longer phrase')).ok).toBe(true)
  })

  it('counts a wrong passphrase against the gate, not as an unreadable vault', async () => {
    const { c } = make(await legacyStorage())
    const refused = await c.unlock('not the phrase')
    expect(refused).toMatchObject({ ok: false, error: 'wrong' })
  })
})

describe('the key that was shown is the key that opens the vault', () => {
  it('writes one vault when create is submitted twice in the same tick', async () => {
    let writes = 0
    const storage = new MemStorage()
    const counted: StorageLike = {
      getItem: (k) => storage.getItem(k),
      removeItem: (k) => storage.removeItem(k),
      setItem: (k, v) => {
        if (k === VAULT_STORAGE_KEY) writes += 1
        storage.setItem(k, v)
      },
    }
    const { c } = make(counted)
    const [a, b] = await Promise.all([
      c.create(PASSPHRASE, PASSPHRASE),
      c.create(PASSPHRASE, PASSPHRASE),
    ])
    expect(a.ok).toBe(true)
    expect(b.ok).toBe(true)
    const display = c.recoveryDisplay() ?? ''
    expect(display).not.toBe('')
    // One write, not two: a second write would have replaced the vault the shown key belongs to.
    expect(writes).toBe(1)
    // The key on screen opens the vault that actually got written, not one that was replaced.
    c.lock('manual')
    expect((await c.unlockWithRecoveryKey(display)).ok).toBe(true)
  })

  it('drops the key text when the vault locks', async () => {
    const { c } = make()
    await c.create(PASSPHRASE, PASSPHRASE)
    expect(c.recoveryDisplay()).not.toBeNull()
    c.lock('manual')
    expect(c.recoveryDisplay()).toBeNull()
  })

  it('drops the key text once the person confirms they wrote it down', async () => {
    const { c } = make()
    await c.create(PASSPHRASE, PASSPHRASE)
    expect(c.confirmRecovery()).toBe(true)
    expect(c.recoveryDisplay()).toBeNull()
    expect(c.recoveryState()).toBe('confirmed')
  })
})
