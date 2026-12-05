/**
 * Reliability targets and error budgets (spec 22/15 REL-1701 … REL-1708).
 */
import { describe, expect, it } from 'vitest'
import {
  OUTAGE_DEFINITIONS,
  RELIABILITY_LIMITS,
  RELIABILITY_TARGETS,
  budgetAction,
  budgetState,
  buildBudgetReport,
  isOutage,
  recordReleaseDecision,
  targetFor,
} from '../src/reliability'

describe('one target per surface (REL-1701)', () => {
  it('states a target, a window and what it measures', () => {
    for (const target of RELIABILITY_TARGETS) {
      expect(target.target).toBeGreaterThan(0.9)
      expect(target.target).toBeLessThanOrEqual(1)
      expect(target.windowDays).toBeGreaterThan(0)
      expect(target.measures.length).toBeGreaterThan(10)
    }
    expect(new Set(RELIABILITY_TARGETS.map((t) => t.surface)).size).toBe(RELIABILITY_TARGETS.length)
  })

  it('throws for a surface with no target instead of assuming one', () => {
    expect(() => targetFor('printer' as never)).toThrow(/No reliability target/)
  })
})

describe('spending a budget (REL-1701, REL-1705)', () => {
  it('turns a target into an allowance and a spend share', () => {
    const state = budgetState({ surface: 'web', total: 10_000, failed: 5 })
    expect(state.allowance).toBe(10)
    expect(state.spent).toBeCloseTo(0.5, 5)
    expect(state.exhausted).toBe(false)
  })

  it('calls the budget exhausted at the allowance', () => {
    expect(budgetState({ surface: 'web', total: 10_000, failed: 10 }).exhausted).toBe(true)
  })

  it('allows at least one failure even for a perfect target', () => {
    expect(
      budgetState({ surface: 'web', total: 1000, failed: 0 }).allowance,
    ).toBeGreaterThanOrEqual(1)
  })

  it('ships, cautions, pauses and fixes first, in that order', () => {
    const at = (failed: number) =>
      budgetAction(budgetState({ surface: 'web', total: 10_000, failed }))
    expect(at(0).action).toBe('ship')
    expect(at(5).action).toBe('ship-with-caution')
    expect(at(10).action).toBe('pause-features')
    expect(at(20).action).toBe('fix-first')
    expect(at(20).messageKey).toBe('budget.fix-first')
  })
})

describe('what counts as an outage (REL-1702)', () => {
  it('needs enough failures, for long enough', () => {
    expect(isOutage({ surface: 'web', total: 1000, failed: 100, minutes: 1 }).reason).toBe(
      'too-short',
    )
    expect(isOutage({ surface: 'web', total: 1000, failed: 3, minutes: 10 }).reason).toBe(
      'too-few-failures',
    )
    expect(isOutage({ surface: 'web', total: 1000, failed: 100, minutes: 10 }).outage).toBe(true)
  })

  it('does not call a low share an outage even with many failures', () => {
    expect(isOutage({ surface: 'web', total: 10_000, failed: 25, minutes: 10 }).reason).toBe(
      'share-below-floor',
    )
  })

  it('has a definition for every surface it targets', () => {
    for (const target of RELIABILITY_TARGETS) {
      expect(OUTAGE_DEFINITIONS.some((d) => d.surface === target.surface)).toBe(true)
    }
  })
})

describe('the report (REL-1706)', () => {
  it('uses words next to the numbers and puts the worst surface first', () => {
    const rows = buildBudgetReport([
      { surface: 'web', total: 10_000, failed: 1 },
      { surface: 'sync', total: 10_000, failed: 60 },
    ])
    expect(rows[0]?.surface).toBe('sync')
    expect(rows[0]?.wording).toBe('spent')
    expect(rows[1]?.wording).toBe('healthy')
  })
})

describe('a release decision names its budget (REL-1707)', () => {
  it('records the budget the decision relied on', () => {
    const decision = recordReleaseDecision({
      version: '1.5.0',
      window: { surface: 'sync', total: 10_000, failed: 30 },
      decidedAt: '2026-12-01T09:00:00.000Z',
    })
    expect(decision.action).toBe('ship-with-caution')
    expect(decision.budget).toEqual({ used: 30, allowance: 50 })
    expect(decision.decidedAt).toBe('2026-12-01T09:00:00.000Z')
  })
})

describe('what the app cannot promise (REL-1708)', () => {
  it('states the limits next to the budgets', () => {
    expect(RELIABILITY_LIMITS.length).toBeGreaterThanOrEqual(3)
    for (const limit of RELIABILITY_LIMITS) expect(limit.length).toBeGreaterThan(20)
  })
})
