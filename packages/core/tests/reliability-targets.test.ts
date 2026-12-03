import { describe, expect, it } from 'vitest'

import {
  BUDGET_WINDOW_DAYS,
  RELIABILITY_SURFACES,
  budgetFor,
  setTarget,
  targetReview,
  type ReliabilityTarget,
} from '../src/reliability/targets'

function target(over: Partial<ReliabilityTarget> = {}): ReliabilityTarget {
  return {
    surface: 'api',
    kind: 'availability',
    allowedFailureMinutes: 43,
    source: 'synthetic probe, 1 minute interval',
    setAt: '2026-12-01T00:00:00.000Z',
    ...over,
  }
}

describe('REL-1701 one reliability target per surface', () => {
  it('names the surfaces once and states the budget window', () => {
    expect(RELIABILITY_SURFACES).toEqual(['web-app', 'api', 'sync', 'notifications'])
    expect(BUDGET_WINDOW_DAYS).toBe(30)
  })

  it('stores a target with its measurement source', () => {
    const result = setTarget([], target())
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.targets[0]!.source).toContain('probe')
  })

  it('refuses a target with no source', () => {
    const result = setTarget([], target({ source: '  ' }))
    expect(result).toMatchObject({ ok: false, reason: 'no-source' })
  })

  it('refuses a surface that is not on the list', () => {
    const result = setTarget([], target({ surface: 'marketing-site' as never }))
    expect(result).toMatchObject({ ok: false, reason: 'unknown-surface' })
  })

  it('refuses a change with no reason and flags a loosened target', () => {
    const first = setTarget([], target())
    expect(first.ok).toBe(true)
    if (!first.ok) return
    const withoutReason = setTarget(first.targets, target({ allowedFailureMinutes: 120 }))
    expect(withoutReason).toMatchObject({ ok: false, reason: 'change-needs-reason' })

    const loosened = setTarget(
      first.targets,
      target({ allowedFailureMinutes: 120, changedReason: 'probe was too noisy' }),
    )
    expect(loosened.ok).toBe(true)
    if (loosened.ok) {
      expect(loosened.loosened).toBe(true)
      expect(targetReview(loosened.targets, first.targets).loosened).toEqual(['api'])
    }
  })

  it('lists a surface with no target rather than giving it a number', () => {
    const result = setTarget([], target())
    if (!result.ok) throw new Error('expected a stored target')
    expect(targetReview(result.targets).untargeted).toEqual(['web-app', 'sync', 'notifications'])
  })

  it('keeps budgets per surface and never pools them', () => {
    const first = setTarget([], target())
    if (!first.ok) throw new Error('expected a stored target')
    const second = setTarget(first.targets, target({ surface: 'sync', allowedFailureMinutes: 10 }))
    if (!second.ok) throw new Error('expected a stored target')
    expect(budgetFor(second.targets, 'api')).toBe(43)
    expect(budgetFor(second.targets, 'sync')).toBe(10)
    expect(budgetFor(second.targets, 'notifications')).toBeNull()
  })

  it('never publishes a target as a guarantee to users', () => {
    expect(targetReview([]).publishedAsGuarantee).toBe(false)
  })
})
