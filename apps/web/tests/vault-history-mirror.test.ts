/**
 * The unlock mirror (spec 27.39, ENC-388): the one-time upload of the history a device already had.
 *
 * The panel reads the server list, so the history a person sees is only as complete as what this
 * device handed over. These tests hold the two promises the mirror makes: every version crosses once,
 * sealed, and a device that could not reach the server keeps its history and tries again next unlock
 * rather than dropping it.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_HISTORY_MIRROR_ITEMS,
  PrivateVaultController,
  VAULT_STORAGE_KEY,
  type MirroredItemHistory,
  type StorageLike,
  type VaultHistoryMirror,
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

const PW = 'a long passphrase'

/** A mirror that records what it was handed and answers whatever it is told to answer. */
function recorder(accepts: () => boolean = () => true) {
  const batches: MirroredItemHistory[] = []
  const mirror: VaultHistoryMirror = {
    async upload(batch) {
      batches.push(batch)
      return accepts()
    },
    async remove() {},
  }
  return { mirror, batches, clear: () => batches.splice(0) }
}

function make(storage: MemStorage, historyMirror?: VaultHistoryMirror) {
  let wall = 1_700_000_000_000
  let n = 0
  const c = new PrivateVaultController({
    storage,
    now: () => wall,
    mono: () => 0,
    bootId: 'boot-1',
    newId: () => `id-${++n}`,
    iterations: 10_000,
    ...(historyMirror ? { historyMirror } : {}),
  })
  return {
    c,
    tick() {
      wall += 1_000
    },
  }
}

/** A vault with one item saved three times, so it holds two revisions and the version in force. */
async function vaultWithHistory() {
  const storage = new MemStorage()
  const m = make(storage)
  await m.c.create(PW, PW)
  const first = await m.c.save({ title: 'bank', body: 'hunter2-first' })
  if (!first.ok) throw new Error('save failed')
  const id = first.item.id
  m.tick()
  await m.c.save({ id, title: 'bank', body: 'hunter2-second' })
  m.tick()
  await m.c.save({ id, title: 'bank', body: 'hunter2-third' })
  m.c.lock()
  return { storage, id }
}

describe('the unlock mirror', () => {
  it('uploads every version once, sealed, and uploads nothing at the next unlock', async () => {
    const { storage, id } = await vaultWithHistory()
    const rec = recorder()
    const m = make(storage, rec.mirror)
    expect(await m.c.unlock(PW)).toMatchObject({ ok: true })

    expect(rec.batches).toHaveLength(1)
    const batch = rec.batches[0]!
    expect(batch.itemId).toBe(id)
    expect(batch.vaultId).toBe(m.c.vaultId())
    expect(batch.versions.map((v) => v.version)).toEqual([1, 2, 3])
    for (const version of batch.versions) {
      expect(version.fingerprint).toMatch(/^[A-Za-z0-9_-]+$/)
      expect(version.sealed.ciphertext.length).toBeGreaterThan(0)
      expect(version.sealed.iv.length).toBeGreaterThan(0)
      expect(version.sealed.wrappedKey.wrapped.length).toBeGreaterThan(0)
      expect(version.pinned).toBe(false)
      expect(version.restoredFrom).toBeNull()
      expect(version.authorUnverified).toBe(false)
    }
    // The bodies never leave the device: a batch is ciphertext and counts.
    const wire = JSON.stringify(batch)
    for (const body of ['hunter2-first', 'hunter2-second', 'hunter2-third']) {
      expect(wire).not.toContain(body)
    }
    // Same plaintext, same fingerprint, so the store can recognise a duplicate without reading it.
    expect(new Set(batch.versions.map((v) => v.fingerprint)).size).toBe(3)

    m.c.lock()
    rec.clear()
    expect(await m.c.unlock(PW)).toMatchObject({ ok: true })
    expect(rec.batches).toHaveLength(0)
  })

  it('keeps the history when the upload fails, and sends it at the next unlock', async () => {
    const { storage, id } = await vaultWithHistory()
    let accept = false
    const rec = recorder(() => accept)
    const m = make(storage, rec.mirror)
    expect(await m.c.unlock(PW)).toMatchObject({ ok: true })
    expect(rec.batches).toHaveLength(1)

    // The device still holds all three versions, and the item is still pending.
    expect(m.c.versions(id).map((v) => v.version)).toEqual([3, 2, 1])
    m.c.lock()
    rec.clear()
    // The server is reachable now: the same versions go, because a failed upload stamped nothing.
    accept = true
    expect(await m.c.unlock(PW)).toMatchObject({ ok: true })
    expect(rec.batches.map((b) => b.versions.map((v) => v.version))).toEqual([[1, 2, 3]])
  })

  it('sends only what is new once the server has the rest', async () => {
    const { storage, id } = await vaultWithHistory()
    const rec = recorder()
    const m = make(storage, rec.mirror)
    await m.c.unlock(PW)
    expect(rec.batches[0]!.versions.map((v) => v.version)).toEqual([1, 2, 3])

    m.tick()
    await m.c.save({ id, title: 'bank', body: 'hunter2-fourth' })
    rec.clear()
    m.c.lock()
    await m.c.unlock(PW)
    expect(rec.batches.map((b) => b.versions.map((v) => v.version))).toEqual([[4]])

    // A pin is a change to a row the server already holds, so that one re-seals every version.
    rec.clear()
    expect(await m.c.syncItemHistory(id, { full: true })).toBe(true)
    expect(rec.batches.map((b) => b.versions.map((v) => v.version))).toEqual([[1, 2, 3, 4]])
  })

  it('never hands a pruned version\u2019s number to a different revision', async () => {
    const { storage, id } = await vaultWithHistory()
    const rec = recorder()
    const m = make(storage, rec.mirror)
    await m.c.unlock(PW)
    expect(rec.batches[0]!.versions.map((v) => v.version)).toEqual([1, 2, 3])

    // A device that has pruned its oldest revision, which is what the cap does at 200 saves. The
    // numbers the server holds must still mean the same bodies: 2 and 3 stay 2 and 3, and 1 is gone
    // rather than handed to what used to be 2.
    const stored = JSON.parse(storage.getItem(VAULT_STORAGE_KEY)!) as {
      items: Record<string, { history?: unknown[] }>
    }
    stored.items[id]!.history!.shift()
    storage.setItem(VAULT_STORAGE_KEY, JSON.stringify(stored))
    m.c.lock()
    rec.clear()
    await m.c.unlock(PW)
    expect(m.c.versions(id).map((v) => v.version)).toEqual([3, 2])

    // The next save takes the next number, not the one the prune freed, and only that goes up.
    m.tick()
    await m.c.save({ id, title: 'bank', body: 'hunter2-fifth' })
    expect(m.c.versions(id).map((v) => v.version)).toEqual([4, 3, 2])
    rec.clear()
    m.c.lock()
    await m.c.unlock(PW)
    expect(rec.batches.map((b) => b.versions.map((v) => v.version))).toEqual([[4]])
  })

  it('bounds one unlock to a batch of items and picks the rest up at the next one', async () => {
    const storage = new MemStorage()
    const m = make(storage)
    await m.c.create(PW, PW)
    for (let i = 0; i < MAX_HISTORY_MIRROR_ITEMS + 1; i += 1) {
      const created = await m.c.save({ title: `item-${i}`, body: `body-${i}-a` })
      if (!created.ok) throw new Error('save failed')
      m.tick()
      await m.c.save({ id: created.item.id, title: `item-${i}`, body: `body-${i}-b` })
      m.tick()
    }
    m.c.lock()

    const rec = recorder()
    const next = make(storage, rec.mirror)
    await next.c.unlock(PW)
    expect(rec.batches).toHaveLength(MAX_HISTORY_MIRROR_ITEMS)
    next.c.lock()
    rec.clear()
    await next.c.unlock(PW)
    expect(rec.batches).toHaveLength(1)
  })
})
