import { describe, expect, it } from 'vitest'
import {
  DRAIN_PER_MINUTE,
  drainPlan,
  retryDelayMs,
  serverEntry,
  type ServerQueueRow,
} from '../src/capture/queue-order'

const row = (id: string, queuedAt: string, over: Partial<ServerQueueRow> = {}): ServerQueueRow => ({
  id,
  state: 'queued',
  attempts: 0,
  parkedReason: null,
  queuedAt,
  nextAttemptAt: queuedAt,
  ...over,
})
const T = (s: number) => new Date(Date.UTC(2026, 11, 4, 12, 0, s)).toISOString()

describe('server queue ordering (CRL-007)', () => {
  it('reads position from queued_at and parked from state', () => {
    expect(serverEntry(row('a', T(1), { state: 'parked', parkedReason: 'x' }))).toMatchObject({
      position: Date.parse(T(1)),
      parked: true,
      code: 'x',
    })
  })

  it('drains oldest first and skips parked, sending and not yet due items', () => {
    const rows = [
      row('b', T(2)),
      row('a', T(1)),
      row('p', T(0), { state: 'parked' }),
      row('s', T(0), { state: 'sending' }),
      row('later', T(0), { nextAttemptAt: T(30) }),
    ]
    expect(drainPlan(rows, Date.parse(T(10)), 0).ids).toEqual(['a', 'b'])
  })

  it('caps the drain at twenty a minute and says to wait when the budget is gone', () => {
    const rows = Array.from({ length: 30 }, (_, i) => row(`r${i}`, T(i)))
    expect(drainPlan(rows, Date.parse(T(40)), 0).ids).toHaveLength(DRAIN_PER_MINUTE)
    expect(drainPlan(rows, Date.parse(T(40)), 15).ids).toHaveLength(5)
    expect(drainPlan(rows, Date.parse(T(40)), 20)).toEqual({ ids: [], waitMs: 60_000 })
  })

  it('backs off longer after each failure', () => {
    expect(retryDelayMs(1)).toBeLessThan(retryDelayMs(3))
    expect(retryDelayMs(0)).toBe(retryDelayMs(1))
  })
})
