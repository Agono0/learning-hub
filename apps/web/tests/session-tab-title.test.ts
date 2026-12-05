/** Tab title for a running focus block (spec 08 ambient focus, AMB-12200 to AMB-12202). */
import { describe, expect, it } from 'vitest'
import {
  baseTitleOf,
  sessionClockSuffix,
  sessionTabTitle,
} from '../src/lib/session-tab-title'

describe('session tab title', () => {
  it('adds the figure after the page title while a block runs (AMB-12200 rules 1, 2)', () => {
    expect(sessionTabTitle('Learning HUB', '24:59')).toBe('Learning HUB · 24:59')
  })

  it('shows no figure when no block runs, so no zero is ever shown (AMB-12200 rule 6)', () => {
    expect(sessionTabTitle('Learning HUB', null)).toBe('Learning HUB')
    expect(sessionClockSuffix(null)).toBeNull()
  })

  it('never shows the figure twice: the old suffix is removed before the new one is added', () => {
    const first = sessionTabTitle('Learning HUB', '24:59')
    const base = baseTitleOf(first, sessionClockSuffix('24:59'))
    expect(sessionTabTitle(base, '24:58')).toBe('Learning HUB · 24:58')
  })

  it('keeps a page title the router set while the figure was showing', () => {
    const withFigure = 'Learning HUB · 10:00'
    const routed = 'Planner · Learning HUB'
    expect(baseTitleOf(routed, sessionClockSuffix('09:59'))).toBe(routed)
    expect(baseTitleOf(withFigure, sessionClockSuffix('10:00'))).toBe('Learning HUB')
  })
})
