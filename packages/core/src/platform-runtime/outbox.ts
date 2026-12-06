/**
 * @file outbox.ts
 * @description The outbox a person sees on Settings > Platform runtime: the writes waiting on this
 * device, what each one is, how old it is, and what the drain will do with it next (ODN-004, ODN-005).
 *
 * The queue module owns the writes and the drain module owns the drain's state. This module is the
 * screen's own view over both: it turns a queue into rows with a label, a freshness bucket and the
 * reason a write failed, and it turns one drain step into the batch to send, so the screen never
 * computes a count of its own that could disagree with the rule.
 *
 * It also answers the three questions the screen has to get right rather than guess:
 * what a new write does with no connection (`decideOffline`), whether the reader is owed an
 * announcement (`shouldAnnounceFailure`), and what the single line at the end says (`drainSummary`).
 * Everything is pure; the caller persists the queue and does the sending.
 */

import {
  discardWrite,
  enqueueWrite,
  markWriteFailed,
  pendingWrites,
  recordAttempt,
  removeWrites,
  retryWrite,
  staleWrites,
  writeCounts,
  type NewWrite,
  type QueuedWrite,
} from '../offline/queue'
import {
  canStartDrain,
  drainProgressText,
  drainSummary,
  IDLE_DRAIN,
  nextBatch,
  recordDrainOutcomes,
  startDrain,
  type DrainOutcome,
  type DrainState,
  type DrainSummary,
} from '../offline/drain'
import type { Translator } from '../i18n'
import type { ConnectivityState } from '../platform-network/network'
import { staleness, stalenessLabel, type StalenessBucket } from '../offlineuse/stale'
import {
  decideOffline,
  outboxLabel,
  shouldAnnounceFailure,
  type ActionKind,
} from '../offlineuse/errors'

/** One row on the outbox list. */
export interface OutboxRow {
  id: string
  /** What the write is, in the caller's own words ("page rename"). */
  kind: string
  state: 'pending' | 'failed'
  /** How old it is, as the freshness rule buckets it. */
  age: StalenessBucket
  /** The catalog key and parameters for that bucket. */
  ageLabel: { key: string; params: { units: number } | Record<string, never> }
  /** Why the server refused it, when it did. */
  reason: string | null
  /** True when it has waited longer than the queue's own limit and is reported once. */
  stale: boolean
  /** True when a retry is offered, which is exactly when the write failed. */
  retryable: boolean
}

export interface OutboxView {
  counts: { pending: number; failed: number }
  /** The one line the header shows while writes wait. */
  label: { key: string; params: { count: number } }
  rows: OutboxRow[]
  /** The writes older than the limit, which are kept and reported once. */
  staleIds: string[]
  /** The batch the drain would send right now; empty while the connection is not online. */
  nextBatch: QueuedWrite[]
  /** True when pressing "send now" would start a drain. */
  canDrain: boolean
  /** The line the reader gets once a drain ends, or null while it runs or before one starts. */
  summary: DrainSummary | null
  /** The progress count, never a spinner. */
  progress: string
}

export interface OutboxOptions {
  nowMs: number
  connection: ConnectivityState
  /** The drain in flight, or IDLE_DRAIN when none is. */
  drain?: DrainState
  /** False while the app is in the background, which pauses the drain rather than losing its place. */
  appInForeground?: boolean
  t: Translator
}

/**
 * The outbox as the screen shows it. A failed write is listed with its reason and a retry; a stale
 * one is listed and named, never dropped, because it is still the reader's work.
 */
export function buildOutboxView(queue: readonly QueuedWrite[], options: OutboxOptions): OutboxView {
  const drain = options.drain ?? IDLE_DRAIN
  const counts = writeCounts(queue)
  const stale = staleWrites(queue, options.nowMs)
  const staleIds = new Set(stale.map((write) => write.id))
  const rows: OutboxRow[] = queue.map((write) => {
    const age = staleness(write.createdAtMs, options.nowMs)
    return {
      id: write.id,
      kind: write.kind,
      state: write.state,
      age: age.bucket,
      ageLabel: stalenessLabel(age),
      reason: write.reason ?? null,
      stale: staleIds.has(write.id),
      retryable: write.state === 'failed',
    }
  })
  const canDrain = canStartDrain(drain, options.connection, queue, options.appInForeground ?? true)
  // The batch is what a drain would send now, which is not the same as what a running drain is
  // sending: an idle outbox still has to show the reader which write goes first.
  const preview: DrainState = drain.running ? drain : { ...IDLE_DRAIN, running: true }
  return {
    counts,
    label: outboxLabel(counts.pending),
    rows,
    staleIds: [...staleIds],
    nextBatch: canDrain ? nextBatch(queue, preview, 3) : [],
    canDrain,
    summary: drainSummary(drain, options.t),
    progress: drainProgressText(drain, options.t),
  }
}

/**
 * The first step of a drain: the state to hold and the writes to send. A drain that may not start
 * answers with the idle state and an empty batch, so the caller has nothing to check.
 */
export function beginDrain(
  queue: readonly QueuedWrite[],
  options: OutboxOptions,
): { state: DrainState; batch: QueuedWrite[]; event?: string } {
  const drain = options.drain ?? IDLE_DRAIN
  const allowed = canStartDrain(drain, options.connection, queue, options.appInForeground ?? true)
  if (!allowed) return { state: drain, batch: [] }
  const step = startDrain(drain, queue)
  return { state: step.state, batch: nextBatch(queue, step.state, 3), event: step.event }
}

/**
 * Apply what the server did with one batch. A refusal is kept with its reason; an accepted write
 * leaves the queue. The drain's own counts come from the rule, so the summary cannot overstate it.
 */
export function applyDrainResults(
  queue: readonly QueuedWrite[],
  state: DrainState,
  outcomes: readonly DrainOutcome[],
  t: Translator,
): { queue: QueuedWrite[]; state: DrainState; summary: DrainSummary | null; event?: string } {
  let next: QueuedWrite[] = [...queue]
  const accepted: string[] = []
  for (const outcome of outcomes) {
    if (outcome.ok) {
      accepted.push(outcome.id)
      continue
    }
    next = markWriteFailed(next, outcome.id, outcome.reason ?? 'the server refused it')
  }
  next = removeWrites(next, accepted)
  const step = recordDrainOutcomes(state, outcomes, pendingWrites(next).length)
  return {
    queue: next,
    state: step.state,
    summary: drainSummary(step.state, t),
    event: step.event,
  }
}

/** Queue a write the reader made with no connection, unless the same write is already waiting. */
export function queueOfflineWrite(
  queue: readonly QueuedWrite[],
  write: NewWrite,
  kind: ActionKind,
): { queue: QueuedWrite[]; decision: ReturnType<typeof decideOffline>; announce: boolean } {
  const decision = decideOffline(kind)
  if (decision.outcome !== 'queued') return { queue: [...queue], decision, announce: false }
  return { queue: enqueueWrite(queue, write), decision, announce: shouldAnnounceFailure(false) }
}

/** Count one attempt at a write, for the backoff a caller keeps beside it. */
export function countAttempt(queue: readonly QueuedWrite[], id: string): QueuedWrite[] {
  return recordAttempt(queue, id)
}

/** Put a failed write back in the queue without changing its id or its idempotency key. */
export function retryOutboxWrite(queue: readonly QueuedWrite[], id: string): QueuedWrite[] {
  return retryWrite(queue, id)
}

/** Drop a write because the reader said so, which is the only way one leaves the queue. */
export function discardOutboxWrite(queue: readonly QueuedWrite[], id: string): QueuedWrite[] {
  return discardWrite(queue, id)
}
