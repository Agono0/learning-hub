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
import { startQueuePump } from './offline-queue-pump'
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

/**
 * What became of a write.
 *
 * The queued arm carries `dropped`: the entries the queue's caps pushed out to make room for this
 * one. That list is part of the outcome rather than an internal detail, because every entry in it
 * is an edit the person made and believed was on its way, and only the caller can say so (#5036).
 */
export type SendOutcome<T> =
  | { queued: false; result: T }
  | { queued: true; entry: QueuedWrite; dropped: QueuedWrite[] }

/** The call this module makes to the server; injectable so a test can fail it on purpose. */
export type QueueTransport = (
  path: string,
  method: QueuedWrite['method'],
  body?: unknown,
) => Promise<unknown>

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
  send: QueueTransport = (p, m, b) => apiSend<T>(p, m, b),
): Promise<SendOutcome<T>> {
  try {
    const result = (await send(path, method, body)) as T
    return { queued: false, result }
  } catch (err) {
    if (!isUnreachable(err)) throw err
    const { entries, dropped } = enqueueWrite({ path, method, body, label })
    announceQueueChange()
    const entry = entries[entries.length - 1]
    if (!entry) throw err
    return { queued: true, entry, dropped }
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

function defaultQueueSend(entry: QueuedWrite): Promise<unknown> {
  return apiSend(entry.path, entry.method, entry.body, { timeoutMs: QUEUED_WRITE_TIMEOUT_MS })
}

let flushInFlight: Promise<FlushResult> | null = null

/**
 * Replays everything queued, in order, through the normal transport.
 *
 * Two screens can ask at the same time — the pump waking a due entry and the settings
 * button — and two concurrent flushes read the same head entry and send it twice. The
 * second caller waits on the first caller's result instead of starting its own.
 *
 * `send` exists for tests: the default is the real transport with the bounded deadline
 * above, and a test that needs to prove the flush stops on a dead server should not have
 * to fake a network.
 */
export async function flushQueuedWrites(
  send: (entry: QueuedWrite) => Promise<unknown> = defaultQueueSend,
): Promise<FlushResult> {
  if (flushInFlight) return flushInFlight
  const run = (async () => {
    const result = await flushQueue(send)
    // The expired entries are part of what this flush did, so they travel with the change
    // notification instead of dying here: a surface that hears the queue changed is also the one
    // that can say a week-old edit was dropped (#5036).
    announceQueueChange({ expired: result.expired })
    return result
  })()
  flushInFlight = run
  try {
    return await run
  } finally {
    if (flushInFlight === run) flushInFlight = null
  }
}

export interface PendingWrites {
  entries: QueuedWrite[]
  count: number
  /** What the last flush dropped because it was too old to replay, until it is acknowledged. */
  expired: QueuedWrite[]
  /** Clear the expired report, once a surface has said it. */
  acknowledgeExpired: () => void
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
  // The last flush's expired entries. Not a second queue and not persisted: it is the outcome of a
  // flush that already happened, held only long enough for a surface to say it out loud.
  const [expired, setExpired] = useState<QueuedWrite[]>([])

  useEffect(() => {
    setEntries(loadQueue())
    return subscribeQueue((next, report) => {
      setEntries(next)
      if (report.expired && report.expired.length > 0) setExpired(report.expired)
    })
  }, [])

  const acknowledgeExpired = useCallback(() => setExpired([]), [])

  const flush = useCallback(async () => {
    await flushQueuedWrites()
    setEntries(loadQueue())
  }, [])

  useEffect(() => {
    if (reachability !== 'online') return
    // The pump owns the retries from here: it arms a timer for the head entry's next
    // attempt time, so a backoff can no longer park the queue until the next reload.
    const pump = startQueuePump({ load: loadQueue, flush: () => flushQueuedWrites() })
    const unsubscribe = subscribeQueue(pump.kick)
    return () => {
      unsubscribe()
      pump.stop()
    }
  }, [reachability])

  return { entries, count: entries.length, expired, acknowledgeExpired, flush }
}
