/**
 * The sync client's batcher (spec 27.17, ENC-162).
 *
 * A save should not map straight to a person at a keyboard, so requests to sync are collected and
 * sent through `shouldSendBatch`: at most once every five seconds, flushed when the person pauses,
 * with up to two seconds of random jitter. The rules live in `@learning-hub/core/vault/sync`; this
 * file only owns the timer and the call.
 */
import {
  BATCH_INTERVAL_MS,
  IDLE_FLUSH_MS,
  jitterMs,
  shouldSendBatch,
  type BatchState,
} from '@learning-hub/core/vault/sync'

export interface SyncBatcher {
  /** Ask for a sync. It is coalesced with anything else waiting. */
  request: () => void
  /** Stop the timer. */
  stop: () => void
  /** What the batcher is holding, for a test or a status line. */
  state: () => BatchState
}

export function createSyncBatcher(opts: {
  send: () => Promise<unknown> | unknown
  now?: () => number
  random?: () => number
  setTimer?: (fn: () => void, ms: number) => unknown
  clearTimer?: (handle: unknown) => void
}): SyncBatcher {
  const now = opts.now ?? (() => Date.now())
  const random = opts.random ?? Math.random
  const setTimer = opts.setTimer ?? ((fn, ms) => setTimeout(fn, ms))
  const clearTimer =
    opts.clearTimer ?? ((handle) => clearTimeout(handle as ReturnType<typeof setTimeout>))

  let state: BatchState = { lastSendAt: null, lastKeystrokeAt: null, pending: 0 }
  let timer: unknown = null
  let sending = false

  const clear = () => {
    if (timer !== null) clearTimer(timer)
    timer = null
  }

  const tick = () => {
    // The timer that called us is spent, so a reschedule from here is not a duplicate.
    timer = null
    const at = now()
    const decision = shouldSendBatch(state, at)
    if (!decision.send) {
      schedule()
      return
    }
    clear()
    const wait = jitterMs(random)
    timer = setTimer(() => {
      timer = null
      if (sending) {
        schedule()
        return
      }
      sending = true
      state = { lastSendAt: now(), lastKeystrokeAt: state.lastKeystrokeAt, pending: 0 }
      void Promise.resolve(opts.send()).finally(() => {
        sending = false
        if (state.pending > 0) schedule()
      })
    }, wait)
  }

  const schedule = () => {
    if (timer !== null) return
    timer = setTimer(tick, Math.min(BATCH_INTERVAL_MS, IDLE_FLUSH_MS) / 2)
  }

  return {
    request() {
      state = { ...state, pending: state.pending + 1, lastKeystrokeAt: now() }
      schedule()
    },
    stop() {
      clear()
    },
    state() {
      return { ...state }
    },
  }
}
