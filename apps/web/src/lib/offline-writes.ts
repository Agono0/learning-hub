'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiSend, isTimeoutError } from './transport'
import {
  type FlushResult,
  type QueuedWrite,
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

/** A failure that means "the server did not answer", as opposed to "the server said no". */
function isUnreachable(err: unknown): boolean {
  if (isTimeoutError(err)) return true
  if (err instanceof Error) {
    return err.name === 'TypeError' || err.name === 'AbortError'
  }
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

/** Replays everything queued, in order, through the normal transport. */
export async function flushQueuedWrites(): Promise<FlushResult> {
  const result = await flushQueue((entry) => apiSend(entry.path, entry.method, entry.body))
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
