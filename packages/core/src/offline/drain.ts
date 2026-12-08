/**
 * @file drain.ts
 * @description Draining the offline write queue when the connection comes back (spec 16.15 ODN-005).
 *
 * A reader who edits for an hour on a train comes back to a queue of writes. Draining it is not one
 * request: it is a bounded number at a time, a count the reader can see, one line at the end, and no
 * second drain if the connection flaps again mid-flight.
 *
 * This module is the drain's own state and the decisions around it, kept pure so a test can run the
 * whole thing with no clock and no network. It never sends anything: the caller sends `nextBatch`,
 * hands the results back through `recordDrainOutcomes`, and asks again. It reads the queue only
 * through `pendingWrites` in `./queue` (ODN-004), so a failed write stays the queue's business and
 * the drain never marks one failed itself.
 *
 * The rules it keeps: at most three requests at a time; progress is a count, never a spinner over the
 * screen; one summary line at the end; a failure does not stop the rest; the drain pauses while the
 * app is in the background; a second reconnect does not start a second drain; and the summary is
 * announced politely and can be dismissed.
 */

import type { Translator } from '../i18n'
import type { ConnectivityState } from '../platform-network/network'
import { pendingWrites, type QueuedWrite } from './queue'

/** How many writes the drain may have in flight at once (rule 1). */
export const DRAIN_CONCURRENCY = 3

/** The events the shell emits around a drain. */
export const DRAIN_STARTED = 'queue.drain_started'
export const DRAIN_FINISHED = 'queue.drain_finished'

export type DrainEvent = typeof DRAIN_STARTED | typeof DRAIN_FINISHED

export interface DrainState {
  /** True from the first batch until the queue has nothing pending left to try (rule 6). */
  running: boolean
  /** True while the app is in the background, which pauses the drain without losing its place (rule 5). */
  paused: boolean
  /** How many writes this drain set out to send, for the progress count (rule 2). */
  total: number
  /** How many the server accepted. */
  saved: number
  /** How many the server refused. Kept, not dropped: the queue still holds them. */
  failed: number
}

/** A drain that has not started, which is where a shell begins. */
export const IDLE_DRAIN: DrainState = {
  running: false,
  paused: false,
  total: 0,
  saved: 0,
  failed: 0,
}

/** A state change, with the event to emit when there is one. */
export interface DrainStep {
  state: DrainState
  event?: DrainEvent
}

/** What the server did with one write the drain sent. */
export interface DrainOutcome {
  id: string
  ok: boolean
  /** Why it was refused, for the queue to keep beside the write. */
  reason?: string
}

/**
 * Whether a drain may start now (rules 1, 5 and 6).
 *
 * It needs a connection that is actually online, a queue with something pending, and no drain already
 * running: a second reconnect during a drain joins the one in flight rather than starting another.
 */
export function canStartDrain(
  state: DrainState,
  connection: ConnectivityState,
  queue: readonly QueuedWrite[],
  appInForeground = true,
): boolean {
  if (state.running) return false
  if (connection !== 'online') return false
  if (!appInForeground) return false
  return pendingWrites(queue).length > 0
}

/** Starts a drain over what is pending right now, and emits `queue.drain_started`. */
export function startDrain(state: DrainState, queue: readonly QueuedWrite[]): DrainStep {
  const total = pendingWrites(queue).length
  return {
    state: { running: true, paused: false, total, saved: 0, failed: 0 },
    event: DRAIN_STARTED,
  }
}

/** Pauses the drain while the app is in the background (rule 5). A drain that is not running is unchanged. */
export function pauseDrain(state: DrainState): DrainState {
  if (!state.running || state.paused) return state
  return { ...state, paused: true }
}

/** Resumes the drain when the app comes back, keeping its counts and its place (rule 5). */
export function resumeDrain(state: DrainState): DrainState {
  if (!state.running || !state.paused) return state
  return { ...state, paused: false }
}

/**
 * The writes to send next: the oldest pending ones, never more than the concurrency limit, and none
 * at all while paused or not running (rules 1 and 5).
 */
export function nextBatch(
  queue: readonly QueuedWrite[],
  state: DrainState,
  concurrency: number = DRAIN_CONCURRENCY,
): QueuedWrite[] {
  if (!state.running || state.paused) return []
  const limit = Math.max(1, Math.floor(concurrency))
  return pendingWrites(queue)
    .sort((a, b) => a.createdAtMs - b.createdAtMs)
    .slice(0, limit)
}

/**
 * Counts what came back and says whether the drain is over (rules 3, 4 and 7).
 *
 * A refused write is counted and left in the queue with its reason; it does not stop the writes after
 * it. The drain finishes when the caller has nothing pending left to try, which it reports as
 * `remainingPending: 0`; the state stays `running` until then, so a second reconnect cannot slip in.
 */
export function recordDrainOutcomes(
  state: DrainState,
  outcomes: readonly DrainOutcome[],
  remainingPending: number,
): DrainStep {
  if (!state.running) return { state }
  let saved = state.saved
  let failed = state.failed
  for (const outcome of outcomes) {
    if (outcome.ok) saved += 1
    else failed += 1
  }
  const done = remainingPending <= 0 && !state.paused
  const next: DrainState = { ...state, saved, failed, running: !done }
  return done ? { state: next, event: DRAIN_FINISHED } : { state: next }
}

/** The count the banner or the queue section shows while draining, never a spinner (rule 2). */
export function drainProgressText(state: DrainState, t: Translator): string {
  if (!state.running) return ''
  return t.t('a16.offline.drain.progress', { done: state.saved + state.failed, total: state.total })
}

export interface DrainSummary {
  /** The one line the reader sees, such as "12 saved, 1 failed" (rule 3). */
  text: string
  /** Announced politely, so it waits for a pause in speech (rule 7). */
  politeness: 'polite'
  dismissible: true
}

/**
 * The single line that reports the outcome once the drain is over, or nothing while it runs (rules 3
 * and 7). A drain where nothing failed says only what was saved; failures are named with their count
 * so the reader knows to look at the queue.
 */
export function drainSummary(state: DrainState, t: Translator): DrainSummary | null {
  if (state.running) return null
  if (state.total === 0) return null
  const parts: string[] = []
  if (state.saved > 0) parts.push(t.t('a16.offline.drain.saved', { count: state.saved }))
  if (state.failed > 0) parts.push(t.t('a16.offline.drain.failed', { count: state.failed }))
  if (parts.length === 0) return null
  // The separator is punctuation the reader's language owns: Arabic uses its own comma.
  return {
    text: parts.join(t.dir === 'rtl' ? '، ' : ', '),
    politeness: 'polite',
    dismissible: true,
  }
}
