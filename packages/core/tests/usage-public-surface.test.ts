/**
 * The public surface of `@learning-hub/core/usage`, imported through the barrel the
 * usage routes and the metering repo import from. A name that leaves this module must
 * fail here rather than at runtime in a route (the usage/warnings GET broke that way
 * when the warnings rewrite dropped `warningSentence` and `warningVisibleFor`).
 */
import { describe, expect, it } from 'vitest'
import * as usage from '../src/usage'
import { warningSentence, warningVisibleFor } from '../src/usage'

const IMPORTED_BY_CALLERS = [
  'WARNING_THRESHOLDS',
  'limitWarnings',
  'resetThresholds',
  'warningBanner',
  'warningSentence',
  'warningVisibleFor',
] as const

describe('@learning-hub/core/usage public surface', () => {
  it('exports every warnings name its importers reach for', () => {
    for (const name of IMPORTED_BY_CALLERS) {
      expect(usage[name], name).toBeDefined()
    }
    expect(typeof warningSentence).toBe('function')
    expect(typeof warningVisibleFor).toBe('function')
  })

  it('serves a stored fire the way the route does', () => {
    const line = warningSentence('cards_monthly', 810, 1000, 0.81)
    expect(line).toContain('810 of 1000')
    expect(line).toContain('81%')
    const fire = { limitKey: 'cards_monthly', threshold: 0.8 }
    const dismissal = {
      workspaceId: 'local',
      memberId: 'm1',
      limitKey: 'cards_monthly',
      share: 0.8,
      cycle: '2026-12',
      dismissedAt: '2026-12-01T00:00:00.000Z',
    }
    expect(warningVisibleFor(fire, [dismissal], 'm1', '2026-12')).toBe(false)
    expect(warningVisibleFor(fire, [dismissal], 'm2', '2026-12')).toBe(true)
  })
})
