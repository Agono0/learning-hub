import { describe, expect, it } from 'vitest'
import {
  OUTBOX_MAX_ITEMS,
  drainOutbox,
  enqueueCapture,
  memoryOutboxStore,
  retryFailed,
} from '../src/capture'

const base = { accountId: 'a1', path: '/api/hud/capture', body: { text: 'x' } }

describe('capture outbox', () => {
  it('queues with a client id as waiting and is idempotent on that id', async () => {
    const store = memoryOutboxStore()
    const r = await enqueueCapture(store, { ...base, clientId: 'c1', now: 1 })
    expect(r.ok && r.item.state).toBe('waiting')
    await enqueueCapture(store, { ...base, clientId: 'c1', now: 2 })
    expect(await store.list()).toHaveLength(1)
  })
  it('refuses the 201st item and keeps the rest', async () => {
    const store = memoryOutboxStore()
    for (let i = 0; i < OUTBOX_MAX_ITEMS; i += 1) {
      await enqueueCapture(store, { ...base, clientId: `c${i}`, now: i })
    }
    const r = await enqueueCapture(store, { ...base, clientId: 'extra', now: 999 })
    expect(r).toEqual({ ok: false, reason: 'full' })
    expect(await store.list()).toHaveLength(OUTBOX_MAX_ITEMS)
  })
  it('sends oldest first and removes sent items', async () => {
    const store = memoryOutboxStore()
    await enqueueCapture(store, { ...base, clientId: 'b', now: 2 })
    await enqueueCapture(store, { ...base, clientId: 'a', now: 1 })
    const order: string[] = []
    const res = await drainOutbox(store, 'a1', async (i) => {
      order.push(i.clientId)
      return 'sent'
    })
    expect(order).toEqual(['a', 'b'])
    expect(res.sent).toBe(2)
    expect(await store.list()).toHaveLength(0)
  })
  it('never sends another account items', async () => {
    const store = memoryOutboxStore()
    await enqueueCapture(store, { ...base, accountId: 'other', clientId: 'c1', now: 1 })
    const res = await drainOutbox(store, 'a1', async () => 'sent')
    expect(res).toMatchObject({ sent: 0, skippedOtherAccount: 1 })
    expect(await store.list()).toHaveLength(1)
  })
  it('records why a send failed, clears it on a retry, and retryFailed resets both', async () => {
    const store = memoryOutboxStore()
    await enqueueCapture(store, {
      clientId: 'v',
      accountId: 'a1',
      path: '/api/capture/quick',
      body: { text: 'x' },
      now: 1,
    })
    await drainOutbox(store, 'a1', async () => ({ failed: 'validation' }))
    let [item] = await store.list()
    expect(item.state).toBe('failed')
    expect(item.code).toBe('validation')

    // Retry all puts it back to waiting with the reason cleared, and a retry that only needs
    // waiting leaves no stale code behind.
    expect(await retryFailed(store, 'a1')).toBe(1)
    ;[item] = await store.list()
    expect(item).toMatchObject({ state: 'waiting', tries: 0, code: null })
    await drainOutbox(store, 'a1', async () => 'retry')
    ;[item] = await store.list()
    expect(item).toMatchObject({ state: 'waiting', tries: 1, code: null })

    // The next real failure records its own reason.
    await drainOutbox(store, 'a1', async () => ({ failed: 'server' }))
    ;[item] = await store.list()
    expect(item.code).toBe('server')
  })

  it('keeps a retry waiting, marks failed, and retryFailed resets it', async () => {
    const store = memoryOutboxStore()
    await enqueueCapture(store, { ...base, clientId: 'r', now: 1 })
    await enqueueCapture(store, { ...base, clientId: 'f', now: 2 })
    await drainOutbox(store, 'a1', async (i) => (i.clientId === 'r' ? 'retry' : 'failed'))
    const states = Object.fromEntries((await store.list()).map((i) => [i.clientId, i.state]))
    expect(states).toEqual({ r: 'waiting', f: 'failed' })
    expect(await retryFailed(store, 'a1')).toBe(1)
    expect((await store.list()).find((i) => i.clientId === 'f')?.state).toBe('waiting')
  })
  it('a thrown send is a retry, and a crash leftover is sent again with the same id', async () => {
    const store = memoryOutboxStore()
    await enqueueCapture(store, { ...base, clientId: 'x', now: 1 })
    await drainOutbox(store, 'a1', async () => {
      throw new Error('net')
    })
    expect((await store.list())[0]?.state).toBe('waiting')
    const ids: string[] = []
    await store.put({ ...(await store.list())[0]!, state: 'sending' })
    await drainOutbox(store, 'a1', async (i) => {
      ids.push(i.clientId)
      return 'sent'
    })
    expect(ids).toEqual(['x'])
  })
})
