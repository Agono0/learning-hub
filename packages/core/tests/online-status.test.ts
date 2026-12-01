/**
 * The marketplace kill switch (spec 07.03 MKT-207).
 */
import { describe, expect, it } from 'vitest'
import {
  describeChange,
  installedItemsWork,
  keepPayload,
  shouldStopAsking,
  statusAnswer,
  statusFresh,
  STATUS_CACHE_MS,
  type KillSwitch,
} from '../src/online/status'

const now = 1_700_000_000_000

const off: KillSwitch = {
  enabled: false,
  reason: 'maintenance',
  changedBy: 'admin-1',
  changedAt: now - 1000,
}

describe('the flag (MKT-207 rules 1, 5, 6)', () => {
  it('answers 200 while enabled and 503 with the reason while off', () => {
    expect(statusAnswer({ ...off, enabled: true, reason: null })).toEqual({
      status: 200,
      body: { enabled: true, reason: null },
    })
    expect(statusAnswer(off)).toEqual({
      status: 503,
      body: { enabled: false, reason: 'maintenance' },
    })
  })

  it('records who changed it and when', () => {
    expect(describeChange(off)).toContain('admin-1')
    expect(describeChange(off)).toContain('disabled')
  })
})

describe('the client (MKT-207 rule 2)', () => {
  it('caches the answer for five minutes', () => {
    const cached = { flag: off, fetchedAt: now, failures: 0 }
    expect(statusFresh(cached, now + STATUS_CACHE_MS - 1)).toBe(true)
    expect(statusFresh(cached, now + STATUS_CACHE_MS)).toBe(false)
  })

  it('stops asking after two failures', () => {
    expect(shouldStopAsking(1)).toBe(false)
    expect(shouldStopAsking(2)).toBe(true)
  })
})

describe('installed items and pending publishes (MKT-207 rules 3, 4, 7)', () => {
  it('keeps installed items working and never removes them', () => {
    expect(installedItemsWork(off)).toBe(true)
  })

  it('keeps a failed publish payload for a later retry', () => {
    const kept = keepPayload({ name: 'My theme' }, 'item-1', now)
    expect(kept).toMatchObject({ itemId: 'item-1', keptAt: now })
  })
})
