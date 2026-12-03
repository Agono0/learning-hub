import { describe, expect, it } from 'vitest'

import {
  CORE_ACTIONS,
  MAINTENANCE_NOTICE_HOURS,
  OUTAGE_MIN_AFFECTED_SHARE,
  RECOVERY_HOLD_MINUTES,
  classifyFailure,
  closesOutage,
  openOutage,
} from '../src/reliability/outages'

const START = '2026-12-01T10:00:00.000Z'

describe('REL-1702 what counts as an outage', () => {
  it('states the core actions and the bars it uses', () => {
    expect(CORE_ACTIONS).toEqual(['sign-in', 'load-planner', 'start-session', 'submit-review'])
    expect(OUTAGE_MIN_AFFECTED_SHARE).toBe(0.05)
    expect(RECOVERY_HOLD_MINUTES).toBe(15)
    expect(MAINTENANCE_NOTICE_HOURS).toBe(24)
  })

  it('does not open an outage for one failed request', () => {
    const decision = classifyFailure({
      surface: 'api',
      startedAt: START,
      affectedRequests: 1,
      totalRequests: 1000,
      coreActionFailed: false,
    })
    expect(decision.verdict).toBe('degradation')
    expect(decision.spendsAvailabilityBudget).toBe(false)
    expect(
      openOutage(
        decision,
        {
          surface: 'api',
          startedAt: START,
          affectedRequests: 1,
          totalRequests: 1000,
          coreActionFailed: false,
        },
        'o1',
      ),
    ).toMatchObject({ kind: 'degradation' })
  })

  it('opens an outage when a core action cannot complete', () => {
    const input = {
      surface: 'api',
      startedAt: START,
      affectedRequests: 1,
      totalRequests: 1000,
      coreActionFailed: true,
    }
    const decision = classifyFailure(input)
    expect(decision.verdict).toBe('outage')
    expect(decision.spendsAvailabilityBudget).toBe(true)
    expect(openOutage(decision, input, 'o2')).toMatchObject({ kind: 'outage', surface: 'api' })
  })

  it('opens an outage at the stated share of failed requests', () => {
    const at = classifyFailure({
      surface: 'api',
      startedAt: START,
      affectedRequests: 50,
      totalRequests: 1000,
      coreActionFailed: false,
    })
    expect(at.verdict).toBe('outage')
    const below = classifyFailure({
      surface: 'api',
      startedAt: START,
      affectedRequests: 49,
      totalRequests: 1000,
      coreActionFailed: false,
    })
    expect(below.verdict).toBe('degradation')
  })

  it('excludes maintenance only when it was announced at least 24 hours ahead', () => {
    const announced = classifyFailure({
      surface: 'api',
      startedAt: START,
      affectedRequests: 900,
      totalRequests: 1000,
      coreActionFailed: true,
      maintenanceAnnouncedAt: '2026-11-30T09:00:00.000Z',
    })
    expect(announced.verdict).toBe('excluded-maintenance')
    expect(announced.spendsAvailabilityBudget).toBe(false)

    const late = classifyFailure({
      surface: 'api',
      startedAt: START,
      affectedRequests: 900,
      totalRequests: 1000,
      coreActionFailed: true,
      maintenanceAnnouncedAt: '2026-12-01T09:00:00.000Z',
    })
    expect(late.verdict).toBe('outage')
  })

  it('ends by measurement, not by declaration', () => {
    const record = {
      id: 'o3',
      surface: 'api',
      startedAt: START,
      affectedShare: 0.2,
      kind: 'outage' as const,
    }
    expect(
      closesOutage({
        record,
        healthySince: '2026-12-01T10:10:00.000Z',
        now: '2026-12-01T10:20:00.000Z',
      }),
    ).toBe(false)
    expect(
      closesOutage({
        record,
        healthySince: '2026-12-01T10:00:00.000Z',
        now: '2026-12-01T10:20:00.000Z',
      }),
    ).toBe(true)
  })

  it('opens no record when nothing failed', () => {
    const input = {
      surface: 'api',
      startedAt: START,
      affectedRequests: 0,
      totalRequests: 1000,
      coreActionFailed: false,
    }
    const decision = classifyFailure(input)
    expect(decision.verdict).toBe('not-an-outage')
    expect(openOutage(decision, input, 'o4')).toBeNull()
  })
})
