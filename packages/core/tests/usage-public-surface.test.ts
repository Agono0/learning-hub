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
    // Called, not inspected: the sentence the route renders, and the two ends of the visibility
    // rule - at or past the limit is never shown, and a dismissal for this member and cycle hides it.
    expect(warningSentence('cards_monthly', 810, 1000, 0.81)).toContain('81%')
    expect(
      warningVisibleFor({ limitKey: 'cards_monthly', threshold: 0.8 }, [], 'm1', '2026-12'),
    ).toBe(true)
    expect(
      warningVisibleFor({ limitKey: 'cards_monthly', threshold: 1 }, [], 'm1', '2026-12'),
    ).toBe(false)
    expect(
      warningVisibleFor(
        { limitKey: 'cards_monthly', threshold: 0.8 },
        [{ memberId: 'm1', limitKey: 'cards_monthly', share: 0.8, cycle: '2026-12' }],
        'm1',
        '2026-12',
      ),
    ).toBe(false)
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
