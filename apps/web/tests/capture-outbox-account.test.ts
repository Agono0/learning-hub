// @vitest-environment happy-dom
/**
 * CAP-2 (spec 17.06 CAP-007, 17.65 SWK-002): the outbox is scoped per sign-in, not per device.
 *
 * The store used to tag every item with the fixed `local` account, so a capture one account
 * queued offline would drain under whoever signed in next, and a guest's queue survived sign-out.
 * These cases pin the new rule: items are tagged with the signed-in principal's id (passed in
 * from the page, so this test drives two accounts), `local` stays only as the anonymous fallback,
 * a drain sends one account's rows only, and sign-out removes the four capture keys plus the
 * account's rows and every guest-marked row, naming each in the sign-out line.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { OutboxItem } from '@learning-hub/core/capture'
import { outboxItemMark } from '@learning-hub/core/capture'
import {
  CAPTURE_SIGNOUT_KEYS,
  OUTBOX_ACCOUNT,
  createOutboxStore,
  currentOutboxAccount,
  drainOutboxDurably,
  removeAccountCaptures,
  setOutboxScope,
  type ScopedOutboxItem,
  type StorageEnv,
} from '@/lib/capture-outbox-store'
import { enterGuest, signOutGuest } from '@/lib/reading-guest'

const env: StorageEnv = {
  freeBytes: async () => null,
  cacheBytes: async () => 0,
  clearCaches: async () => 0,
}

function backend() {
  let stored: OutboxItem[] = []
  return {
    read: () => stored,
    write: (items: OutboxItem[]) => {
      stored = items
      return true
    },
  }
}

function item(clientId: string, accountId: string, queuedAt = 1): OutboxItem {
  return {
    clientId,
    accountId,
    path: '/api/hud/capture',
    body: { text: clientId },
    queuedAt,
    tries: 0,
    state: 'waiting',
  }
}

async function rowsOf(store: { list(): Promise<OutboxItem[]> }): Promise<ScopedOutboxItem[]> {
  return (await store.list()) as ScopedOutboxItem[]
}

beforeEach(() => {
  window.localStorage.clear()
  window.sessionStorage.clear()
})

afterEach(() => {
  setOutboxScope(null)
})

describe('capture outbox: account scope', () => {
  it('tags an item with the signed-in account instead of the device fallback', async () => {
    setOutboxScope({ accountId: 'account-a', session: 'account' })
    const store = createOutboxStore(backend(), env)
    await store.put(item('c1', OUTBOX_ACCOUNT))
    const rows = await rowsOf(store)
    expect(rows[0]?.accountId).toBe('account-a')
    expect(rows[0]?.sessionMark).toBeUndefined()
    expect(currentOutboxAccount()).toBe('account-a')
  })

  it('keeps the anonymous fallback when nobody is signed in', async () => {
    const store = createOutboxStore(backend(), env)
    await store.put(item('c1', OUTBOX_ACCOUNT))
    const rows = await rowsOf(store)
    expect(rows[0]?.accountId).toBe('local')
    expect(currentOutboxAccount()).toBe('local')
  })

  it('marks a guest session item on the row, and the rule says sign-out removes it', async () => {
    setOutboxScope({ accountId: OUTBOX_ACCOUNT, session: 'guest' })
    const store = createOutboxStore(backend(), env)
    await store.put(item('g1', OUTBOX_ACCOUNT))
    const rows = await rowsOf(store)
    expect(rows[0]?.sessionMark).toBe('guest')
    expect(outboxItemMark('guest')).toEqual({ sessionMark: 'guest', removedOnSignOut: true })
  })

  it('lets a test drive two accounts through one store when no scope is set', async () => {
    const store = createOutboxStore(backend(), env)
    await store.put(item('a1', 'account-a', 1))
    await store.put(item('b1', 'account-b', 2))
    const rows = await rowsOf(store)
    expect(rows.map((r) => r.accountId)).toEqual(['account-a', 'account-b'])
  })

  it('drains one account and leaves another account’s rows untouched', async () => {
    const store = createOutboxStore(backend(), env)
    await store.put(item('a1', 'account-a', 1))
    await store.put(item('a2', 'account-a', 2))
    await store.put(item('b1', 'account-b', 3))
    const result = await drainOutboxDurably(store, 'account-a', async () => 'sent')
    expect(result).toEqual({ sent: 2, retry: 0, failed: 0, skippedOtherAccount: 1 })
    const rows = await rowsOf(store)
    expect(rows.map((r) => r.clientId)).toEqual(['b1'])
    expect(rows[0]?.state).toBe('waiting')
  })
})

describe('capture outbox: sign-out removal', () => {
  it('removes exactly the four capture keys and the account’s rows, guest rows named', async () => {
    for (const key of CAPTURE_SIGNOUT_KEYS) window.localStorage.setItem(key, 'x')
    window.localStorage.setItem('lh.unrelated', 'keep')

    const store = createOutboxStore(backend(), env)
    setOutboxScope({ accountId: OUTBOX_ACCOUNT, session: 'guest' })
    await store.put(item('g1', OUTBOX_ACCOUNT, 1))
    setOutboxScope(null)
    await store.put(item('a1', 'account-a', 2))
    await store.put(item('b1', 'account-b', 3))

    const removal = await removeAccountCaptures(store, 'account-a')

    expect(removal.keys).toEqual([...CAPTURE_SIGNOUT_KEYS])
    expect(removal.keys).toHaveLength(4)
    for (const key of CAPTURE_SIGNOUT_KEYS) expect(window.localStorage.getItem(key)).toBeNull()
    expect(window.localStorage.getItem('lh.unrelated')).toBe('keep')

    // The account's own row and the guest-marked row leave; the other account's row stays.
    expect(removal.rows.map((r) => r.clientId).sort()).toEqual(['a1', 'g1'])
    expect(removal.rows.find((r) => r.clientId === 'g1')?.sessionMark).toBe('guest')
    expect((await rowsOf(store)).map((r) => r.clientId)).toEqual(['b1'])
  })

  it('reports the removed keys and the guest capture by name in the sign-out line', async () => {
    for (const key of CAPTURE_SIGNOUT_KEYS) window.localStorage.setItem(key, 'x')
    window.localStorage.setItem('reading.progress', 'x')
    enterGuest()

    const store = createOutboxStore(backend(), env)
    setOutboxScope({ accountId: OUTBOX_ACCOUNT, session: 'guest' })
    await store.put(item('g1', OUTBOX_ACCOUNT, 1))
    setOutboxScope(null)
    await store.put(item('b1', 'account-b', 2))

    const report = await signOutGuest({ outbox: store, accountId: OUTBOX_ACCOUNT })

    for (const key of CAPTURE_SIGNOUT_KEYS) expect(report.cleared).toContain(key)
    expect(report.cleared).toContain('reading.progress')
    expect(report.cleared).toContain('reading.guest')
    expect(report.cleared).toContain('capture.outbox.guest.g1')
    for (const key of CAPTURE_SIGNOUT_KEYS) expect(window.localStorage.getItem(key)).toBeNull()
    expect((await rowsOf(store)).map((r) => r.clientId)).toEqual(['b1'])
  })
})
