/**
 * The two retry rules the retired `core/capture/retry.ts` owned, back in the drain (S22): a
 * server's Retry-After sets the next attempt time instead of the fixed backoff, and the drain
 * pauses while the page has been hidden for more than a minute.
 */
import { describe, expect, it } from 'vitest'
import type { OutboxItem } from '@learning-hub/core/capture'
import {
  DRAIN_HIDDEN_PAUSE_MS,
  createOutboxStore,
  drainOutboxDurably,
  drainPausedWhileHidden,
  noteRetryAfter,
  retryAfterAttemptAt,
} from '@/lib/capture-outbox-store'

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

describe('the hidden pause', () => {
  it('pauses only after the page has been hidden for more than a minute', () => {
    expect(drainPausedWhileHidden(null, 100_000)).toBe(false)
    expect(drainPausedWhileHidden(0, DRAIN_HIDDEN_PAUSE_MS)).toBe(false)
    expect(drainPausedWhileHidden(0, DRAIN_HIDDEN_PAUSE_MS + 1)).toBe(true)
  })

  it('sends nothing while paused and everything once visible again', async () => {
    const store = memory()
    await store.put(row('a', 1))
    const sent: string[] = []
    const send = async (i: OutboxItem) => (sent.push(i.clientId), 'sent' as const)
    const now = 10_000_000
    const paused = await drainOutboxDurably(store, 'local', send, {
      dueAt: () => null,
      now: () => now,
      hiddenSince: now - DRAIN_HIDDEN_PAUSE_MS - 1,
    })
    expect(paused).toMatchObject({ sent: 0, retry: 0, failed: 0 })
    expect(sent).toEqual([])
    expect(await store.list()).toHaveLength(1)
    await drainOutboxDurably(store, 'local', send, {
      dueAt: () => null,
      now: () => now,
      hiddenSince: null,
    })
    expect(sent).toEqual(['a'])
  })
})

describe('Retry-After', () => {
  it('sets an attempt time only from a positive number', () => {
    expect(retryAfterAttemptAt(undefined, 1_000)).toBeNull()
    expect(retryAfterAttemptAt(0, 1_000)).toBeNull()
    expect(retryAfterAttemptAt(-5, 1_000)).toBeNull()
    expect(retryAfterAttemptAt(Number.NaN, 1_000)).toBeNull()
    expect(retryAfterAttemptAt(5_000, 1_000)).toBe(6_000)
  })

  it('beats the fixed backoff: the row waits for the server time, then goes', async () => {
    const store = memory()
    await store.put(row('ra-1', 1))
    const sent: string[] = []
    const send = async (i: OutboxItem) => (sent.push(i.clientId), 'sent' as const)
    // The server said wait 30 s; the share schedule would have gone after 2 s.
    noteRetryAfter('ra-1', 30_000, 1_000)
    await drainOutboxDurably(store, 'local', send, { now: () => 5_000 })
    expect(sent).toEqual([])
    await drainOutboxDurably(store, 'local', send, { now: () => 31_000 })
    expect(sent).toEqual(['ra-1'])
  })
})
