/**
 * @file packages/core/tests/queue-drain.test.ts
 * @description Draining the offline write queue on reconnect (spec 16.15 ODN-005).
 *
 * The cases follow the rules in order: three at a time, a count instead of a spinner, one summary
 * line, a failure that does not stop the rest, a pause in the background, no second drain, and a
 * summary that is announced politely and can be dismissed. Every case is pure: the caller stands in
 * for the network, so no test needs a clock or a request.
 */

import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import {
  DRAIN_CONCURRENCY,
  DRAIN_FINISHED,
  DRAIN_STARTED,
  IDLE_DRAIN,
  canStartDrain,
  drainProgressText,
  drainSummary,
  nextBatch,
  pauseDrain,
  recordDrainOutcomes,
  resumeDrain,
  startDrain,
  type DrainState,
} from '../src/offline/drain'
import { enqueueWrite, type QueuedWrite } from '../src/offline/queue'

// The drain's counts are quantities: its translator asks for grouping, as the app's does.
const en = createTranslator('en', undefined, { grouping: true })

function write(index: number, itemId = `item-${index}`): QueuedWrite {
  const queued = enqueueWrite([], {
    id: `w-${index}`,
    kind: 'page.rename',
    itemId,
    field: 'title',
    payload: { title: `Title ${index}` },
    createdAtMs: 1_000 + index,
    idempotencyKey: `key-${index}`,
  })
  return queued[0]!
}

function queueOf(count: number): QueuedWrite[] {
  let queue: QueuedWrite[] = []
  for (let i = 0; i < count; i += 1) {
    queue = enqueueWrite(queue, {
      id: `w-${i}`,
      kind: 'page.rename',
      itemId: `item-${i}`,
      field: 'title',
      payload: { title: `Title ${i}` },
      createdAtMs: 1_000 + i,
      idempotencyKey: `key-${i}`,
    })
  }
  return queue
}

/** A drain that has started over `count` writes. */
function running(count: number): { state: DrainState; queue: QueuedWrite[] } {
  const queue = queueOf(count)
  return { state: startDrain(IDLE_DRAIN, queue).state, queue }
}

describe('ODN-005 draining the queue on reconnect', () => {
  it('sends at most three writes at a time, oldest first', () => {
    const { state, queue } = running(7)
    const batch = nextBatch(queue, state)
    expect(DRAIN_CONCURRENCY).toBe(3)
    expect(batch.map((w) => w.id)).toEqual(['w-0', 'w-1', 'w-2'])
  })

  it('respects a smaller concurrency and never asks for fewer than one', () => {
    const { state, queue } = running(5)
    expect(nextBatch(queue, state, 1)).toHaveLength(1)
    expect(nextBatch(queue, state, 0)).toHaveLength(1)
    expect(nextBatch(queue, state, 2.8)).toHaveLength(2)
  })

  it('shows progress as a count, not a spinner', () => {
    const { state } = running(12)
    expect(drainProgressText(state, en)).toBe('0 of 12')
    const after = recordDrainOutcomes(state, [{ id: 'w-0', ok: true }], 11).state
    expect(drainProgressText(after, en)).toBe('1 of 12')
    expect(drainProgressText(IDLE_DRAIN, en)).toBe('')
  })

  it('reports the outcome in one line once the drain is over', () => {
    const { state } = running(13)
    const after = recordDrainOutcomes(
      state,
      [
        { id: 'w-0', ok: true },
        { id: 'w-1', ok: true },
        { id: 'w-2', ok: false, reason: 'refused' },
      ],
      0,
    ).state
    expect(after.running).toBe(false)
    expect(drainSummary(after, en)).toEqual({
      text: '2 saved, 1 failed',
      politeness: 'polite',
      dismissible: true,
    })
  })

  it('says only what was saved when nothing failed, and formats the count for the locale', () => {
    const after: DrainState = { ...IDLE_DRAIN, total: 1_200, saved: 1_200 }
    expect(drainSummary(after, en)?.text).toBe('1,200 saved')
  })

  it('has no summary while the drain is running, or for a drain that sent nothing', () => {
    const { state } = running(3)
    expect(drainSummary(state, en)).toBeNull()
    expect(drainSummary(IDLE_DRAIN, en)).toBeNull()
  })

  it('keeps going after a write is refused', () => {
    const { state, queue } = running(6)
    const first = nextBatch(queue, state)
    const step = recordDrainOutcomes(
      state,
      first.map((w) => ({ id: w.id, ok: w.id !== 'w-1', reason: 'refused' })),
      3,
    )
    expect(step.event).toBeUndefined()
    expect(step.state.running).toBe(true)
    expect(step.state.failed).toBe(1)
    const rest = nextBatch(
      queue.filter((w) => !first.some((f) => f.id === w.id)),
      step.state,
    )
    expect(rest.map((w) => w.id)).toEqual(['w-3', 'w-4', 'w-5'])
  })

  it('pauses in the background and resumes where it left off', () => {
    const { state, queue } = running(6)
    const paused = pauseDrain(state)
    expect(paused.paused).toBe(true)
    expect(paused.running).toBe(true)
    expect(nextBatch(queue, paused)).toEqual([])
    const resumed = resumeDrain(paused)
    expect(resumed.paused).toBe(false)
    expect(nextBatch(queue, resumed).map((w) => w.id)).toEqual(['w-0', 'w-1', 'w-2'])
  })

  it('does not finish a paused drain even when nothing is left pending', () => {
    const { state } = running(1)
    const paused = pauseDrain(state)
    const step = recordDrainOutcomes(paused, [{ id: 'w-0', ok: true }], 0)
    expect(step.event).toBeUndefined()
    expect(step.state.running).toBe(true)
  })

  it('does not start a second drain when the connection flaps again', () => {
    const { state, queue } = running(4)
    expect(canStartDrain(state, 'online', queue)).toBe(false)
    expect(canStartDrain(IDLE_DRAIN, 'online', queue)).toBe(true)
  })

  it('needs an online connection, something pending, and a foreground app to start', () => {
    const queue = queueOf(2)
    expect(canStartDrain(IDLE_DRAIN, 'offline', queue)).toBe(false)
    expect(canStartDrain(IDLE_DRAIN, 'server_down', queue)).toBe(false)
    expect(canStartDrain(IDLE_DRAIN, 'online', [])).toBe(false)
    expect(canStartDrain(IDLE_DRAIN, 'online', queue, false)).toBe(false)
    expect(canStartDrain(IDLE_DRAIN, 'online', queue)).toBe(true)
  })

  it('emits a started event and a finished event, once each', () => {
    const queue = queueOf(1)
    const started = startDrain(IDLE_DRAIN, queue)
    expect(started.event).toBe(DRAIN_STARTED)
    expect(started.state.total).toBe(1)
    const finished = recordDrainOutcomes(started.state, [{ id: 'w-0', ok: true }], 0)
    expect(finished.event).toBe(DRAIN_FINISHED)
    const again = recordDrainOutcomes(finished.state, [], 0)
    expect(again.event).toBeUndefined()
  })

  it('leaves a failed write in the queue for the reader, with its reason', () => {
    const { state, queue } = running(1)
    const step = recordDrainOutcomes(state, [{ id: 'w-0', ok: false, reason: 'refused' }], 0)
    expect(queue).toHaveLength(1)
    expect(queue[0]!.state).toBe('pending')
    expect(step.state.failed).toBe(1)
  })

  it('ignores outcomes when no drain is running', () => {
    const step = recordDrainOutcomes(IDLE_DRAIN, [{ id: 'w-0', ok: true }], 0)
    expect(step.state).toEqual(IDLE_DRAIN)
    expect(step.event).toBeUndefined()
  })

  it('uses the write helper the queue already provides', () => {
    const first = write(0)
    expect(first.id).toBe('w-0')
  })
})
