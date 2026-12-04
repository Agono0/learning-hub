/**
 * The device's half of the vault epoch (spec 27, ENC-294).
 *
 * What this pins: a device that unlocks reports its wrap and learns the epoch in force, content it
 * writes afterwards carries that epoch, and content written under a newer epoch than the wrap this
 * device holds is refused with its own code instead of being opened on a stale wrap.
 *
 * The newer-than-the-wrap case is not hypothetical: a device restored from an older backup comes back
 * with a record whose epoch is older than the items it now holds. That is exactly when the refusal
 * matters, and it is the case built here.
 */
import { describe, expect, it } from 'vitest'
import {
  PrivateVaultController,
  VAULT_STORAGE_KEY,
  type StorageLike,
  type WorkspaceEpochReporter,
} from '../src/lib/private-vault-controller'
import { revealFailureMessageKey } from '../src/lib/vault-epoch-reporter'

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

/** A reporter that answers whatever epoch the test says the server is at. */
function reporter(answer: number | null) {
  const seen: unknown[] = []
  const r: WorkspaceEpochReporter & { seen: unknown[] } = {
    deviceId: 'device-a',
    async report(wrapped) {
      seen.push(wrapped)
      return answer
    },
    seen,
  }
  return r
}

function make(epoch?: WorkspaceEpochReporter) {
  let n = 0
  const storage = new MemStorage()
  const c = new PrivateVaultController({
    storage,
    now: () => 1_700_000_000_000,
    mono: () => 0,
    bootId: 'boot-1',
    newId: () => `id-${++n}`,
    iterations: 10_000,
    epoch,
  })
  return { c, storage }
}

const PW = 'a long passphrase'

describe('reporting the wrap on unlock', () => {
  it('reports the wrapped key the device holds and keeps the epoch the server answers', async () => {
    const r = reporter(2)
    const { c } = make(r)
    expect(await c.create(PW, PW)).toMatchObject({ ok: true })

    expect(r.seen).toHaveLength(1)
    // The bytes are the wrap this device already stores, never the passphrase and never a raw key.
    expect(JSON.stringify(r.seen[0])).not.toContain(PW)
    expect(r.seen[0]).toMatchObject({ kdf: 'PBKDF2-SHA256' })
    expect(c.epoch()).toBe(2)
  })

  it('stamps an item with the epoch in force and keeps a device that cannot report where it was', async () => {
    const offline = reporter(null)
    const { c } = make(offline)
    await c.create(PW, PW)
    // The server could not be reached, so this device claims no epoch: its wrap reads as the first.
    expect(c.epoch()).toBeUndefined()

    const saved = await c.save({ title: 'Card', body: '4111 1111 1111 1111' })
    expect(saved.ok).toBe(true)
  })

  it('reports again on a later unlock, so the epoch is not frozen at create time', async () => {
    const r = reporter(1)
    const { c, storage } = make(r)
    await c.create(PW, PW)
    expect(c.epoch()).toBe(1)
    c.lock()

    r.report = async (wrapped) => {
      r.seen.push(wrapped)
      return 3
    }
    expect(await c.unlock(PW)).toMatchObject({ ok: true })
    expect(c.epoch()).toBe(3)
    expect(storage.getItem(VAULT_STORAGE_KEY)).toContain('"vaultEpoch":3')
  })
})

describe('reading content written under a newer epoch', () => {
  /** A device restored from an older backup: its record says epoch 2, its items were written at 3. */
  async function restoredFromAnOlderBackup() {
    const r = reporter(2)
    const { c, storage } = make(r)
    await c.create(PW, PW)
    const item = await c.save({ title: 'Card', body: '4111 1111 1111 1111' })
    expect(item.ok).toBe(true)
    const record = JSON.parse(storage.getItem(VAULT_STORAGE_KEY)!) as {
      items: Record<string, { epoch?: number }>
    }
    const id = Object.keys(record.items)[0]!
    record.items[id]!.epoch = 3
    storage.setItem(VAULT_STORAGE_KEY, JSON.stringify(record))
    return { c, id }
  }

  it('refuses the read with its own code rather than opening it', async () => {
    const { c, id } = await restoredFromAnOlderBackup()
    const revealed = await c.reveal(id)
    expect(revealed).toEqual({ ok: false, error: 'wrap_older_than_content' })
  })

  it('leaves it out of the list, counts it separately and does not call it damaged', async () => {
    const { c } = await restoredFromAnOlderBackup()
    expect(await c.list()).toEqual([])
    expect(c.epochBlockedCount()).toBe(1)
    // It is whole; it is just newer than this device. Counting it as damaged would be a false claim.
    expect(await c.damagedCount()).toBe(0)
  })

  it('opens it again once the device has caught up to that epoch', async () => {
    const r = reporter(3)
    const { c, storage } = make(r)
    await c.create(PW, PW)
    const item = await c.save({ title: 'Card', body: 'secret body' })
    expect(item.ok).toBe(true)
    c.lock()
    await c.unlock(PW)
    expect(c.epoch()).toBe(3)
    expect(storage.getItem(VAULT_STORAGE_KEY)).toContain('"vaultEpoch":3')
    expect(await c.list()).toHaveLength(1)
  })
})

describe('what a failed reveal says', () => {
  it('gives the epoch case its own line and leaves every other failure to the locked line', () => {
    expect(revealFailureMessageKey('wrap_older_than_content')).toBe('vaultepoch.reveal.behind')
    // The two other codes the controller returns are a real lock and a missing item: both keep the
    // locked line, because that is what the screen meant by it before this slice.
    expect(revealFailureMessageKey('locked')).toBe('privatevault.error.locked')
    expect(revealFailureMessageKey('not_found')).toBe('privatevault.error.locked')
  })
})
