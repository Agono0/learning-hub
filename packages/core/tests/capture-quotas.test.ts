import { describe, expect, it } from 'vitest'
import {
  DEFAULT_CAPTURE_LIMITS as L,
  admitCapture,
  limitsForPlan,
  quotaStatus,
} from '../src/capture/quotas'

describe('capture quotas (RLS-005)', () => {
  it('warns at 80 percent and limits at 100', () => {
    expect(quotaStatus({ itemsToday: 159, totalBytes: 0 }).level).toBe('ok')
    expect(quotaStatus({ itemsToday: 160, totalBytes: 0 })).toMatchObject({
      level: 'warning',
      limitedBy: 'items',
    })
    expect(quotaStatus({ itemsToday: 200, totalBytes: 0 }).level).toBe('limit')
    expect(quotaStatus({ itemsToday: 0, totalBytes: L.totalBytes * 0.85 })).toMatchObject({
      level: 'warning',
      limitedBy: 'bytes',
    })
  })

  it('nothing is dropped: at the limit a capture waits and says when it can go', () => {
    expect(admitCapture({ itemsToday: 200, totalBytes: 0 }, 10)).toEqual({
      admit: false,
      wait: true,
      reason: 'items',
      retryAfter: 'tomorrow',
    })
    expect(admitCapture({ itemsToday: 0, totalBytes: L.totalBytes - 5 }, 10)).toMatchObject({
      admit: false,
      reason: 'bytes',
      retryAfter: 'free-space',
    })
  })

  it('admits with a warning when the capture crosses 80 percent', () => {
    expect(admitCapture({ itemsToday: 10, totalBytes: 0 }, 10)).toEqual({
      admit: true,
      warn: false,
    })
    expect(admitCapture({ itemsToday: 159, totalBytes: 0 }, 10)).toEqual({
      admit: true,
      warn: true,
    })
  })

  it('is the same for every user; a plan can only raise limits', () => {
    expect(limitsForPlan()).toEqual(L)
    expect(limitsForPlan({ itemsPerDay: 10 })).toEqual(L)
    expect(limitsForPlan({ itemsPerDay: 500 }).itemsPerDay).toBe(500)
  })
})
