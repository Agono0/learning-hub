import { describe, expect, it } from 'vitest'
import {
  CollabOfflineQueue,
  MemoryQueueStore,
  COLLAB_QUEUE_MAX_BYTES,
  COLLAB_QUEUE_MAX_OPS,
  COLLAB_QUEUE_STALE_AFTER_MS,
  clearDataWarnings,
  payloadBytes,
} from '../src/collaborative'

const DAY = 24 * 60 * 60 * 1000
const NOW = 1_800_000_000_000

async function open(
  caps?: { maxOps?: number; maxBytes?: number },
  store = new MemoryQueueStore<string>(),
) {
  const q = new CollabOfflineQueue<string>('page-1', store, caps)
  await q.load()
  return { q, store }
}

describe('CollabOfflineQueue: persistence and order', () => {
  it('requires load() before use', async () => {
    const q = new CollabOfflineQueue<string>('p', new MemoryQueueStore())
    await expect(q.push('a', 'x', NOW)).rejects.toThrow(/load/)
  })

  it('numbers operations in local order and survives a reload', async () => {
    const { q, store } = await open()
    await q.push('a', 'one', NOW)
    await q.push('b', 'two', NOW + 1)
    await q.push('c', 'three', NOW + 2)
    const reopened = new CollabOfflineQueue<string>('page-1', store)
    await reopened.load()
    expect(reopened.length).toBe(3)
    const sent: string[] = []
    await reopened.replay(async (op) => void sent.push(op.payload), NOW + 10)
    expect(sent).toEqual(['one', 'two', 'three'])
  })

  it('keeps counting after a reload instead of reusing sequence numbers', async () => {
    const { q, store } = await open()
    await q.push('a', 'one', NOW)
    await q.push('b', 'two', NOW)
    const again = new CollabOfflineQueue<string>('page-1', store)
    await again.load()
    const r = await again.push('c', 'three', NOW)
    expect(r.ok && r.op.seq).toBe(3)
  })

  it('keeps one page queue apart from another', async () => {
    const store = new MemoryQueueStore<string>()
    const a = new CollabOfflineQueue<string>('A', store)
    const b = new CollabOfflineQueue<string>('B', store)
    await a.load()
    await b.load()
    await a.push('1', 'a-edit', NOW)
    expect(b.length).toBe(0)
    const b2 = new CollabOfflineQueue<string>('B', store)
    await b2.load()
    expect(b2.length).toBe(0)
  })
})

describe('CollabOfflineQueue: replay', () => {
  it('sends in order and empties the queue', async () => {
    const { q } = await open()
    for (const p of ['a', 'b', 'c']) await q.push(p, p, NOW)
    const sent: string[] = []
    const r = await q.replay(async (op) => void sent.push(op.opId), NOW + 1)
    expect(sent).toEqual(['a', 'b', 'c'])
    expect(r).toMatchObject({ sent: 3, remaining: 0, heldStale: 0, dropped: 0 })
    expect(q.length).toBe(0)
  })

  it('stops at the first failure and keeps that operation and everything after it', async () => {
    const { q, store } = await open()
    for (const p of ['a', 'b', 'c', 'd']) await q.push(p, p, NOW)
    const r = await q.replay(async (op) => {
      if (op.opId === 'c') throw new Error('offline')
    }, NOW + 1)
    expect(r.sent).toBe(2)
    expect(r.remaining).toBe(2)
    expect(r.stoppedAt).toEqual({ seq: 3, error: 'offline' })
    const left = (await store.load('page-1')).map((o) => o.opId)
    expect(left).toEqual(['c', 'd'])
  })

  it('removes an operation from the store as soon as it is accepted, so a crash resends at most one', async () => {
    const { q, store } = await open()
    for (const p of ['a', 'b', 'c']) await q.push(p, p, NOW)
    let calls = 0
    await q.replay(async () => {
      calls += 1
      // At the moment the second send is attempted, the first is already gone from storage.
      if (calls === 2) expect((await store.load('page-1')).map((o) => o.opId)).toEqual(['b', 'c'])
    }, NOW + 1)
  })

  it('resumes the next time exactly where it stopped', async () => {
    const { q } = await open()
    for (const p of ['a', 'b', 'c']) await q.push(p, p, NOW)
    await q.replay(async (op) => {
      if (op.opId === 'b') throw new Error('x')
    }, NOW + 1)
    const sent: string[] = []
    await q.replay(async (op) => void sent.push(op.opId), NOW + 2)
    expect(sent).toEqual(['b', 'c'])
  })
})

describe('CollabOfflineQueue: seven day age gate', () => {
  it('holds an operation older than 7 days instead of replaying it', async () => {
    const { q } = await open()
    await q.push('old', 'old', NOW - 8 * DAY)
    await q.push('new', 'new', NOW - 1 * DAY)
    const sent: string[] = []
    const r = await q.replay(async (op) => void sent.push(op.opId), NOW)
    // `new` was queued after `old`, so it waits behind it. Replaying it first would reorder the edits.
    expect(sent).toEqual([])
    expect(r.heldStale).toBe(2)
    expect(q.length).toBe(2)
  })

  it('replays the fresh operations that come before a stale one', async () => {
    const { q } = await open()
    await q.push('fresh', 'f', NOW - 1 * DAY)
    await q.push('stale', 's', NOW - 9 * DAY)
    const part = q.partition(NOW)
    expect(part.fresh.map((o) => o.opId)).toEqual(['fresh'])
    expect(part.stale?.ops.map((o) => o.opId)).toEqual(['stale'])
  })

  it('treats exactly seven days as still fresh', async () => {
    const { q } = await open()
    await q.push('edge', 'e', NOW - COLLAB_QUEUE_STALE_AFTER_MS)
    expect(q.partition(NOW).stale).toBeNull()
    expect(q.partition(NOW + 1).stale).not.toBeNull()
  })

  it('applies held operations on request, in their original order, without holding them twice', async () => {
    const { q } = await open()
    await q.push('a', 'a', NOW - 10 * DAY)
    await q.push('b', 'b', NOW - 9 * DAY)
    expect(await q.applyStale(NOW)).toBe(2)
    const sent: string[] = []
    await q.replay(async (op) => void sent.push(op.opId), NOW + 1)
    expect(sent).toEqual(['a', 'b'])
  })

  it('discards held operations on request and counts them', async () => {
    const { q } = await open()
    await q.push('a', 'a', NOW - 10 * DAY)
    await q.push('b', 'b', NOW - 9 * DAY)
    expect(await q.discardStale(NOW)).toBe(2)
    expect(q.length).toBe(0)
    expect(q.dropped).toBe(2)
  })

  it('does nothing when nothing is stale', async () => {
    const { q } = await open()
    await q.push('a', 'a', NOW)
    expect(await q.applyStale(NOW)).toBe(0)
    expect(await q.discardStale(NOW)).toBe(0)
    expect(q.length).toBe(1)
  })
})

describe('CollabOfflineQueue: caps', () => {
  it('goes read-only at the operation cap and refuses the next edit with a reason', async () => {
    const { q } = await open({ maxOps: 3 })
    for (const p of ['a', 'b', 'c']) expect((await q.push(p, p, NOW)).ok).toBe(true)
    expect(q.readOnlyReason()).toBe('queue_full_ops')
    expect(await q.push('d', 'd', NOW)).toEqual({ ok: false, readOnly: 'queue_full_ops' })
    expect(q.length).toBe(3)
  })

  it('goes read-only at the byte cap', async () => {
    const one = payloadBytes('x'.repeat(100))
    const { q } = await open({ maxBytes: one * 2 })
    expect((await q.push('a', 'x'.repeat(100), NOW)).ok).toBe(true)
    expect((await q.push('b', 'x'.repeat(100), NOW)).ok).toBe(true)
    expect(q.readOnlyReason()).toBe('queue_full_bytes')
  })

  it('refuses an operation that would cross the byte cap rather than squeezing it in', async () => {
    const one = payloadBytes('x'.repeat(100))
    const { q } = await open({ maxBytes: one * 2 - 1 })
    expect((await q.push('a', 'x'.repeat(100), NOW)).ok).toBe(true)
    expect(await q.push('b', 'x'.repeat(100), NOW)).toEqual({
      ok: false,
      readOnly: 'queue_full_bytes',
    })
  })

  it('frees room as operations are sent, and lets the user edit again', async () => {
    const { q } = await open({ maxOps: 2 })
    await q.push('a', 'a', NOW)
    await q.push('b', 'b', NOW)
    expect(q.readOnlyReason()).not.toBeNull()
    await q.replay(async () => {}, NOW + 1)
    expect(q.readOnlyReason()).toBeNull()
    expect((await q.push('c', 'c', NOW + 2)).ok).toBe(true)
  })

  it('defaults to 5,000 operations and 10 MB', () => {
    expect(COLLAB_QUEUE_MAX_OPS).toBe(5_000)
    expect(COLLAB_QUEUE_MAX_BYTES).toBe(10 * 1024 * 1024)
  })

  it('never silently discards to make room', async () => {
    const { q } = await open({ maxOps: 2 })
    await q.push('a', 'a', NOW)
    await q.push('b', 'b', NOW)
    await q.push('c', 'c', NOW)
    expect(q.dropped).toBe(0)
    expect(q.length).toBe(2)
  })
})

describe('CollabOfflineQueue: missing blocks', () => {
  it('drops operations for a block that no longer exists and reports which', async () => {
    const { q } = await open()
    await q.push('a', 'edit b1', NOW, 'b1')
    await q.push('b', 'edit b2', NOW, 'b2')
    await q.push('c', 'page-level', NOW)
    const gone = await q.dropMissingBlocks((id) => id !== 'b2')
    expect(gone.map((o) => o.opId)).toEqual(['b'])
    expect(q.length).toBe(2)
    expect(q.dropped).toBe(1)
  })

  it('drops them during replay and counts them in the result', async () => {
    const { q } = await open()
    await q.push('a', 'edit b1', NOW, 'b1')
    await q.push('b', 'edit b2', NOW, 'b2')
    const sent: string[] = []
    const r = await q.replay(
      async (op) => void sent.push(op.opId),
      NOW + 1,
      (id) => id === 'b1',
    )
    expect(sent).toEqual(['a'])
    expect(r.dropped).toBe(1)
  })

  it('persists the drop so a reload does not bring the operation back', async () => {
    const { q, store } = await open()
    await q.push('a', 'edit b1', NOW, 'b1')
    await q.dropMissingBlocks(() => false)
    expect(await store.load('page-1')).toEqual([])
  })

  it('keeps everything when every block still exists', async () => {
    const { q } = await open()
    await q.push('a', 'x', NOW, 'b1')
    expect(await q.dropMissingBlocks(() => true)).toEqual([])
    expect(q.dropped).toBe(0)
  })
})

describe('clearDataWarnings', () => {
  it('names each page with queued operations and its count', () => {
    expect(
      clearDataWarnings([
        { pageId: 'A', length: 3, bytes: 300 },
        { pageId: 'B', length: 0, bytes: 0 },
        { pageId: 'C', length: 1, bytes: 40 },
      ]),
    ).toEqual([
      { pageId: 'A', operations: 3, bytes: 300 },
      { pageId: 'C', operations: 1, bytes: 40 },
    ])
  })

  it('returns nothing when every queue is empty', () => {
    expect(clearDataWarnings([{ pageId: 'A', length: 0, bytes: 0 }])).toEqual([])
  })
})
