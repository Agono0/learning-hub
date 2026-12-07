/**
 * The unlock mirror against the real sync route (spec 27.39, ENC-388).
 *
 * The controller test beside this one uses a recorder, which proves the controller hands over a batch
 * and stamps the item. It cannot prove the batch is something the server accepts. This file closes
 * that gap with the route itself: a real unlock of a real vault, the batch the client builds from it,
 * and the web handler's own sync, store and body routes on the other side. What it asserts is what a
 * person's private history depends on - every version crosses once, the server stores ciphertext it
 * cannot open, and the route accepts the same shape the device sends.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  PrivateVaultController,
  type MirroredItemHistory,
  type StorageLike,
  type VaultHistoryMirror,
} from '../src/lib/private-vault-controller'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-vault-mirror-route-')), 'api.db')

const ORIGIN = 'http://localhost:3000'
const WS = 'ws-vault-mirror'
const PW = 'a long passphrase'

type SyncMod = typeof import('@/server/handlers/vault/history/sync/route')
type BodyMod = typeof import('@/server/handlers/vault/history/body/route')
type ListMod = typeof import('@/server/handlers/vault/history/route')

let sync: SyncMod
let body: BodyMod
let list: ListMod
let owner: TestOwner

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

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  db.getDb()
    .insert(db.workspaces)
    .values({
      id: WS,
      name: 'Vault mirror probe',
      slug: 'vault-mirror-probe',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: new Date().toISOString(),
    })
    .run()
  db.getDb()
    .insert(db.workspaceMembers)
    .values({
      id: 'member-vault-mirror',
      workspaceId: WS,
      actorId: owner.actorId,
      email: 'owner@example.com',
      displayName: 'Vault mirror probe',
      role: 'owner',
      state: 'active',
      removedAt: null,
    })
    .run()
  sync = await import('@/server/handlers/vault/history/sync/route')
  body = await import('@/server/handlers/vault/history/body/route')
  list = await import('@/server/handlers/vault/history/route')
})

/**
 * The mirror the shell injects, with the route in place of the network: the same mapping the client
 * builds (`vault-history-client.ts`), handed to the real handler as the owner. A batch the route
 * refuses answers false, exactly as a 4xx would, so the controller's retry rule is under test too.
 */
function routeMirror(answers: Array<{ status: number; json: Record<string, unknown> }> = []) {
  const mirror: VaultHistoryMirror = {
    async upload(batch: MirroredItemHistory) {
      const response = await sync.POST(
        owner.request('/api/vault/history/sync', {
          method: 'POST',
          json: {
            workspaceId: WS,
            vaultId: batch.vaultId,
            itemId: batch.itemId,
            versions: batch.versions.map((version) => ({
              version: version.version,
              savedAt: version.savedAt,
              author: version.author,
              authorUnverified: version.authorUnverified,
              pinned: version.pinned,
              restoredFrom: version.restoredFrom,
              fingerprint: version.fingerprint,
              bytes: version.bytes,
              iv: version.sealed.iv,
              ciphertext: version.sealed.ciphertext,
              wrappedKeyIv: version.sealed.wrappedKey.iv,
              wrappedKey: version.sealed.wrappedKey.wrapped,
            })),
          },
        }),
      )
      const json = (await response.json()) as Record<string, unknown>
      answers.push({ status: response.status, json })
      return response.ok
    },
  }
  return { mirror, answers }
}

function make(storage: MemStorage, historyMirror?: VaultHistoryMirror, prefix = 'a') {
  let wall = 1_700_000_000_000
  let n = 0
  const c = new PrivateVaultController({
    storage,
    now: () => wall,
    mono: () => 0,
    bootId: 'boot-1',
    newId: () => `${prefix}-${++n}`,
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

describe('an unlock against the real sync route', () => {
  it('uploads ciphertext the route accepts, and the server never holds a readable body', async () => {
    const storage = new MemStorage()
    const first = make(storage, undefined, 'a')
    await first.c.create(PW, PW)
    const created = await first.c.save({ title: 'bank', body: 'hunter2-first' })
    if (!created.ok) throw new Error('save failed')
    const id = created.item.id
    first.tick()
    await first.c.save({ id, title: 'bank', body: 'hunter2-second' })
    first.tick()
    await first.c.save({ id, title: 'bank', body: 'hunter2-third' })
    first.c.lock()

    const { mirror, answers } = routeMirror()
    const m = make(storage, mirror, 'a')
    expect(await m.c.unlock(PW)).toMatchObject({ ok: true })

    expect(answers).toHaveLength(1)
    expect(answers[0]!.status).toBe(200)
    expect(answers[0]!.json).toMatchObject({
      itemId: id,
      imported: [1, 2, 3],
      skipped: [],
      count: 3,
    })

    // The list the panel reads: three versions, metadata only, no ciphertext in it.
    const listed = await list.GET(
      owner.request(`/api/vault/history?workspaceId=${WS}&vaultId=${m.c.vaultId()}&itemId=${id}`),
    )
    expect(listed.status).toBe(200)
    const view = (await listed.json()) as { count: number; entries: Array<Record<string, unknown>> }
    expect(view.count).toBe(3)
    expect(JSON.stringify(view)).not.toContain('ciphertext')
    expect(view.entries.map((entry) => entry.version).sort()).toEqual([1, 2, 3])

    // The body route serves what the device sealed: a nonce, a ciphertext and a wrapped content key,
    // and nothing a reader could open without the vault key that never left the device.
    const fetched = await body.GET(
      owner.request(
        `/api/vault/history/body?workspaceId=${WS}&vaultId=${m.c.vaultId()}&itemId=${id}&version=2`,
      ),
    )
    expect(fetched.status).toBe(200)
    const sealed = (await fetched.json()) as {
      sealed: { iv: string; ciphertext: string; wrappedKey: { iv: string; wrapped: string } }
    }
    expect(sealed.sealed.iv.length).toBeGreaterThan(0)
    expect(sealed.sealed.ciphertext.length).toBeGreaterThan(0)
    expect(sealed.sealed.wrappedKey.wrapped.length).toBeGreaterThan(0)
    const wire = JSON.stringify(sealed)
    for (const plain of ['hunter2-first', 'hunter2-second', 'hunter2-third', 'bank']) {
      expect(wire).not.toContain(plain)
    }

    // A second unlock sends nothing: the route already holds all three.
    m.c.lock()
    const again = routeMirror()
    const second = make(storage, again.mirror, 'a')
    await second.c.unlock(PW)
    expect(again.answers).toHaveLength(0)
  })

  it('leaves the item pending when the route refuses, and lands it once the route accepts', async () => {
    const storage = new MemStorage()
    const first = make(storage, undefined, 'b')
    await first.c.create(PW, PW)
    const created = await first.c.save({ title: 'card', body: 'hunter2-card-a' })
    if (!created.ok) throw new Error('save failed')
    const id = created.item.id
    first.tick()
    await first.c.save({ id, title: 'card', body: 'hunter2-card-b' })
    first.c.lock()

    // A mirror that never reaches the route, as an offline unlock would be.
    const offline: VaultHistoryMirror = { upload: async () => false }
    const away = make(storage, offline, 'b')
    expect(await away.c.unlock(PW)).toMatchObject({ ok: true })
    away.c.lock()

    const { mirror, answers } = routeMirror()
    const back = make(storage, mirror, 'b')
    await back.c.unlock(PW)
    expect(answers[0]!.json).toMatchObject({ imported: [1, 2], count: 2 })
  })
})
