/**
 * Timing of writes (spec 27.17, ENC-162).
 *
 * A save should not map straight to a person at a keyboard, so writes are batched into one sync
 * request at most every five seconds while the person types, sent when that interval elapses or when
 * they stop for two seconds (rule 1), with up to two seconds of random jitter on each send (rule 2).
 * The server still sees a batch count and a time, which is informative over a long period, and we say
 * so rather than claiming otherwise (rule 3). A person who is offline accumulates writes and sends
 * them on reconnect, which is a burst the server can see (rule 4). There is no cover traffic, because
 * the cost would fall on the person's battery and data plan for a small gain (rule 5). The interval is
 * measured from the last send and is not reset by each keystroke (rule 6).
 */

export const BATCH_INTERVAL_MS = 5_000
export const IDLE_FLUSH_MS = 2_000
export const MAX_JITTER_MS = 2_000

export interface BatchState {
  /** When the last batch was sent, or null when nothing was sent yet. */
  lastSendAt: number | null
  /** When the person last typed. */
  lastKeystrokeAt: number | null
  /** How many changes are waiting. */
  pending: number
}

export type BatchDecision =
  { send: false } | { send: true; reason: 'interval' | 'idle' | 'offline' }

/**
 * Decide whether to send now. The interval runs from the last send, so a keystroke never resets it
 * (rule 6); a person who stops typing for two seconds flushes what is waiting.
 */
export function shouldSendBatch(state: BatchState, now: number, online = true): BatchDecision {
  if (state.pending === 0) return { send: false }
  if (!online) return { send: false }
  if (state.lastSendAt === null) return { send: true, reason: 'interval' }
  if (now - state.lastSendAt >= BATCH_INTERVAL_MS) return { send: true, reason: 'interval' }
  if (state.lastKeystrokeAt !== null && now - state.lastKeystrokeAt >= IDLE_FLUSH_MS)
    return { send: true, reason: 'idle' }
  return { send: false }
}

/** Rule 2: up to two seconds, taken from the caller's randomness so it is testable. */
export function jitterMs(random: () => number = Math.random): number {
  return Math.floor(random() * (MAX_JITTER_MS + 1))
}

/** Rule 4: a reconnect flushes everything that accumulated, in one burst. */
export function onReconnect(state: BatchState): BatchDecision {
  return state.pending > 0 ? { send: true, reason: 'offline' } : { send: false }
}

/** Rule 3 and rule 5, in the words the screens use. */
export const REMAINING_INFERENCE_KEY = 'metadata.timing.remaining'
export const NO_COVER_TRAFFIC_KEY = 'metadata.timing.noCover'
