/** The drain waits for the share retry budget and a person's Retry skips it (CAP-12, CAP-8). */
import { describe, expect, it } from 'vitest'
import type { OutboxItem } from '@learning-hub/core/capture'
import { createOutboxStore, drainOutboxDurably } from '@/lib/capture-outbox-store'
import { shareRetryDueAt, SHARE_RETRY_KEY } from '@/lib/share-retry-schedule'

function memory() {
  let rows: OutboxItem[] = []
  return createOutboxStore({ read: () => [...rows], write: (next) => ((rows = next), true) })
}
const row = (clientId: string, queuedAt: number): OutboxItem =>
  ({
    clientId,
    accountId: 'local',
    path: '/api/hud/capture',
    body: { text: clientId },
    queuedAt,
    tries: 1,
    state: 'waiting',
  }) as OutboxItem

describe('drain and the share retry budget', () => {
  it('skips a row whose next attempt has not come and sends it once it has', async () => {
    const store = memory()
    await store.put(row('a', 1))
    await store.put(row('b', 2))
    const sent: string[] = []
    const send = async (i: OutboxItem) => (sent.push(i.clientId), 'sent' as const)
    let now = 1_000
    const dueAt = (id: string) => (id === 'a' ? 5_000 : null)
    await drainOutboxDurably(store, 'local', send, { dueAt, now: () => now })
    expect(sent).toEqual(['b'])
    expect((await store.list()).map((i) => i.clientId)).toEqual(['a'])
    now = 5_000
    await drainOutboxDurably(store, 'local', send, { dueAt, now: () => now })
    expect(sent).toEqual(['b', 'a'])
  })

  it('sends a row a person retried even before it is due', async () => {
    const store = memory()
    await store.put(row('a', 1))
    const sent: string[] = []
    await drainOutboxDurably(store, 'local', async (i) => (sent.push(i.clientId), 'sent'), {
      dueAt: () => 9_999_999,
      now: () => 1,
      force: new Set(['a']),
    })
    expect(sent).toEqual(['a'])
  })

  it('does not send a row the server already holds', async () => {
    const store = memory()
    await store.put({ ...row('a', 1), serverQueued: true } as OutboxItem)
    const sent: string[] = []
    await drainOutboxDurably(store, 'local', async (i) => (sent.push(i.clientId), 'sent'), {
      dueAt: () => null,
    })
    expect(sent).toEqual([])
    expect(await store.list()).toHaveLength(1)
  })

  it('reads the due time from the stored schedule and nothing else', () => {
    const data = {
      entries: { a: { retries: 1, nextAttemptAt: 8_000, lastAttemptAt: 1 }, b: null },
      droppedNotice: 0,
    }
    const storage = {
      getItem: (k: string) => (k === SHARE_RETRY_KEY ? JSON.stringify(data) : null),
    }
    expect(shareRetryDueAt('a', storage)).toBe(8_000)
    expect(shareRetryDueAt('zzz', storage)).toBeNull()
    expect(shareRetryDueAt('a', { getItem: () => 'not json' })).toBeNull()
    expect(shareRetryDueAt('a', null)).toBeNull()
  })
})
