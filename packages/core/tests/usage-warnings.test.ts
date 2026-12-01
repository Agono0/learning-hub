import { describe, expect, it } from 'vitest'
import {
  WARNING_THRESHOLDS,
  limitWarnings,
  resetThresholds,
  warningBanner,
} from '../src/usage/warnings'

describe('limit approaching warnings (LMT-001 and LMT-002)', () => {
  it('fires once at the highest crossed threshold with the count and the share', () => {
    const warnings = limitWarnings({
      reading: { limitKey: 'cards', count: 810, limit: 1000 },
      periodId: '2026-06',
      alreadyFired: [],
    })
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.threshold).toBe(0.8)
    expect(warnings[0]?.line).toContain('810 of 1000')
    expect(warnings[0]?.line).toContain('81%')
    expect(warnings[0]?.actions.map((a) => a.target)).toEqual(['/settings/usage', '/settings/plan'])
  })

  it('fires only the higher threshold when two are crossed at once', () => {
    const warnings = limitWarnings({
      reading: { limitKey: 'cards', count: 990, limit: 1000 },
      periodId: '2026-06',
      alreadyFired: [],
    })
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.threshold).toBe(WARNING_THRESHOLDS[1])
  })

  it('never repeats a threshold in the same cycle', () => {
    const fired = [{ periodId: '2026-06', limitKey: 'cards', threshold: 0.8 }]
    expect(
      limitWarnings({
        reading: { limitKey: 'cards', count: 850, limit: 1000 },
        periodId: '2026-06',
        alreadyFired: fired,
      }),
    ).toHaveLength(0)
    expect(
      limitWarnings({
        reading: { limitKey: 'cards', count: 850, limit: 1000 },
        periodId: '2026-07',
        alreadyFired: fired,
      }),
    ).toHaveLength(1)
  })

  it('never warns on an unlimited limit', () => {
    expect(
      limitWarnings({
        reading: { limitKey: 'cards', count: 10_000, limit: null },
        periodId: '2026-06',
        alreadyFired: [],
      }),
    ).toHaveLength(0)
  })

  it('resets a threshold when usage drops back below it', () => {
    const fired = [
      { periodId: '2026-06', limitKey: 'cards', threshold: 0.8 },
      { periodId: '2026-06', limitKey: 'cards', threshold: 0.95 },
    ]
    const kept = resetThresholds({
      reading: { limitKey: 'cards', count: 700, limit: 1000 },
      periodId: '2026-06',
      fired,
    })
    expect(kept).toEqual([])
    const partly = resetThresholds({
      reading: { limitKey: 'cards', count: 900, limit: 1000 },
      periodId: '2026-06',
      fired,
    })
    expect(partly.map((f) => f.threshold)).toEqual([0.8])
  })

  it('shows a banner with two actions to someone who can act, and nothing to someone who cannot', () => {
    const warning = limitWarnings({
      reading: { limitKey: 'cards', count: 900, limit: 1000 },
      periodId: '2026-06',
      alreadyFired: [],
    })[0]
    if (!warning) throw new Error('expected a warning')
    const admin = warningBanner({ warning, viewerCanAct: true })
    expect(admin.visible).toBe(true)
    expect(admin.actions).toHaveLength(2)
    expect(admin.blocks).toBe(false)
    expect(warningBanner({ warning, viewerCanAct: false }).visible).toBe(false)
  })
})
