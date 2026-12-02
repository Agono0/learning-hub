'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiSend, isTimeoutError } from './transport'
import {
  type FlushResult,
  type QueuedWrite,
  type SingleFlushOutcome,
  flushOne,
  announceQueueChange,
  enqueueWrite,
  flushQueue,
  loadQueue,
  subscribeQueue,
} from './offline-queue'
import { useReachability } from './reachability'

/**
 * The bridge between the queue and the app: a write that can be made now or kept, a
 * flush that runs when the server comes back, and a count the UI can show.
 */

/**
 * A failure that means "the server did not answer", as opposed to "the server said no".
 *
 * An `AbortError` is deliberately NOT one of them: that is a caller cancelling, and
 * queueing a write the user cancelled would save work they told us to drop. The
 * transport's own deadline arrives as a `HubApiError` with code `timeout`, which is a
 * different thing and does queue.
 */
function isUnreachable(err: unknown): boolean {
  if (isTimeoutError(err)) return true
  if (err instanceof Error) return err.name === 'TypeError'
  return false
}

export type SendOutcome<T> = { queued: false; result: T } | { queued: true; entry: QueuedWrite }

/**
 * Try the write now; if the server cannot be reached, keep it instead of losing it.
 *
 * A refusal (4xx) is rethrown: the server made a decision, and queueing it would retry a
 * request it has already rejected. Only "no answer" becomes a queued write.
 */
export async function sendOrQueue<T>(
  path: string,
  method: QueuedWrite['method'],
  body?: unknown,
  label?: string,
): Promise<SendOutcome<T>> {
  try {
    const result = await apiSend<T>(path, method, body)
    return { queued: false, result }
  } catch (err) {
    if (!isUnreachable(err)) throw err
    const { entries } = enqueueWrite({ path, method, body, label })
    announceQueueChange()
    const entry = entries[entries.length - 1]
    if (!entry) throw err
    return { queued: true, entry }
  }
}

/**
 * A queued write gets a shorter deadline than a normal call. The flush runs when the app
 * thinks the server is back, and if it is wrong the first entry should give up quickly
 * rather than hold the button for the transport's full 30 seconds.
 */
export const QUEUED_WRITE_TIMEOUT_MS = 10_000

/** Sends one queued write, because the user pointed at it. */
export async function sendQueuedWrite(id: string): Promise<SingleFlushOutcome> {
  const outcome = await flushOne(id, (entry) =>
    apiSend(entry.path, entry.method, entry.body, { timeoutMs: QUEUED_WRITE_TIMEOUT_MS }),
  )
  announceQueueChange()
  return outcome
}

/**
 * Replays everything queued, in order, through the normal transport.
 *
 * `send` exists for tests: the default is the real transport with the bounded deadline
 * above, and a test that needs to prove the flush stops on a dead server should not have
 * to fake a network.
 */
export async function flushQueuedWrites(
  send: (entry: QueuedWrite) => Promise<unknown> = (entry) =>
    apiSend(entry.path, entry.method, entry.body, { timeoutMs: QUEUED_WRITE_TIMEOUT_MS }),
): Promise<FlushResult> {
  const result = await flushQueue(send)
  announceQueueChange()
  return result
}

export interface PendingWrites {
  entries: QueuedWrite[]
  count: number
  flush: () => Promise<void>
}

/**
 * Pending writes, flushed automatically the moment the server is reachable again.
 * The flush is not attempted while degraded: it would fail on the first entry and burn
 * the queue's age limit doing nothing.
 */
export function usePendingWrites(): PendingWrites {
  const reachability = useReachability()
  const [entries, setEntries] = useState<QueuedWrite[]>([])

  useEffect(() => {
    setEntries(loadQueue())
    return subscribeQueue(setEntries)
  }, [])

  const flush = useCallback(async () => {
    await flushQueuedWrites()
    setEntries(loadQueue())
  }, [])

  useEffect(() => {
    if (reachability !== 'online') return
    if (loadQueue().length === 0) return
    void flush()
  }, [reachability, flush])

  return { entries, count: entries.length, flush }
}
