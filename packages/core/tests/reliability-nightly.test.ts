import { describe, expect, it } from 'vitest'

import {
  NIGHTLY_ESCALATE_RUNS,
  NIGHTLY_RETENTION_DAYS,
  nightlyStatus,
  recordNightlyRun,
  type NightlyRun,
} from '../src/reliability/nightly'

const NOW = '2026-12-01T12:00:00.000Z'

function run(over: Partial<NightlyRun> = {}): NightlyRun {
  return { surface: 'web-app', ranAt: '2026-11-30T02:30:00.000Z', state: 'failed', ...over }
}

describe('REL-1704 the nightly run is the budget sensor', () => {
  it('escalates three consecutive failures', () => {
    const runs = [
      run({ ranAt: '2026-11-30T02:30:00.000Z' }),
      run({ ranAt: '2026-11-29T02:30:00.000Z' }),
      run({ ranAt: '2026-11-28T02:30:00.000Z' }),
    ]
    const status = nightlyStatus(runs, { now: NOW })
    expect(NIGHTLY_ESCALATE_RUNS).toBe(3)
    expect(status.consecutiveFailures).toBe(3)
    expect(status.escalate).toBe(true)
  })

  it('does not escalate a streak broken by a pass', () => {
    const runs = [
      run({ ranAt: '2026-11-30T02:30:00.000Z' }),
      run({ ranAt: '2026-11-29T02:30:00.000Z', state: 'passed' }),
      run({ ranAt: '2026-11-28T02:30:00.000Z' }),
    ]
    const status = nightlyStatus(runs, { now: NOW })
    expect(status.consecutiveFailures).toBe(1)
    expect(status.escalate).toBe(false)
  })

  it('records a nightly that did not run as missing, never as passing', () => {
    expect(() => recordNightlyRun({ surface: 'web-app', ranAt: null, state: 'passed' })).toThrow()
    const status = nightlyStatus(
      [recordNightlyRun({ surface: 'web-app', ranAt: null, state: 'missing' })],
      {
        now: NOW,
      },
    )
    expect(status.missing).toBe(1)
  })

  it('keeps runs inside the retention window and drops older ones', () => {
    const runs = [
      run({ ranAt: '2026-11-30T02:30:00.000Z' }),
      run({ ranAt: '2026-06-01T02:30:00.000Z', state: 'passed' }),
    ]
    const status = nightlyStatus(runs, { now: NOW })
    expect(NIGHTLY_RETENTION_DAYS).toBe(90)
    expect(status.kept).toHaveLength(1)
  })

  it('reads the trend from the stored runs, newest first', () => {
    const runs = [
      run({ ranAt: '2026-11-28T02:30:00.000Z' }),
      run({ ranAt: '2026-11-30T02:30:00.000Z', state: 'passed' }),
    ]
    const status = nightlyStatus(runs, { now: NOW })
    expect(status.kept[0]!.state).toBe('passed')
    expect(status.consecutiveFailures).toBe(0)
  })
})
