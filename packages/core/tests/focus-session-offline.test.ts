/** A session never needs the network (spec 08 file 23, AMB-2300). */
import { describe, expect, it } from 'vitest'
import {
  OFFLINE_SAFE_STEPS,
  QUEUE_CAP,
  audioNeedsNetwork,
  chipVisible,
  enqueue,
  pathState,
  stepWorksOffline,
  syncCount,
} from '../src/focus/offline/session-offline'

const item = (id: string, kind: 'record' | 'note' | 'plan-write-back' = 'note') => ({
  id,
  kind,
  idempotencyKey: `k-${id}`,
  createdAtMs: Number(id),
})

describe('the session path', () => {
  it('works offline at every step', () => {
    for (const step of OFFLINE_SAFE_STEPS) expect(stepWorksOffline(step)).toBe(true)
    expect(OFFLINE_SAFE_STEPS).toEqual(['start', 'pause', 'extend', 'end', 'note'])
  })

  it('queues instead of failing', () => {
    expect(pathState(true)).toBe('live')
    expect(pathState(false)).toBe('queued')
  })

  it('never needs the network for sound', () => {
    expect(audioNeedsNetwork()).toBe(false)
  })
})

describe('the queue', () => {
  it('caps at 200 items', () => {
    expect(QUEUE_CAP).toBe(200)
    const queue = Array.from({ length: 200 }, (_, index) => item(String(index)))
    const result = enqueue(queue, item('200'))
    expect(result.queue).toHaveLength(200)
    expect(result.dropped).toHaveLength(1)
  })

  it('never drops a session record to make room', () => {
    const queue = [
      item('0', 'record'),
      ...Array.from({ length: 199 }, (_, index) => item(String(index + 1))),
    ]
    const result = enqueue(queue, item('300'))
    expect(result.queue.some((entry) => entry.kind === 'record')).toBe(true)
    expect(result.dropped.every((entry) => entry.kind !== 'record')).toBe(true)
  })

  it('syncs a session that spanned the reconnect once', () => {
    expect(syncCount([item('1', 'record'), item('1', 'record')])).toBe(1)
  })

  it('keeps the chip out of shared space mode', () => {
    expect(chipVisible(false)).toBe(true)
    expect(chipVisible(true)).toBe(false)
  })
})
