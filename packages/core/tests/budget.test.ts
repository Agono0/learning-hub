/**
 * @file packages/core/tests/budget.test.ts
 * @description The step budget for core tasks (spec 16.67 OBS-001).
 *
 * The cases follow the rules in order: the table, measuring against it, a regression when a task gains
 * a step, and the listed exceptions reported rather than counted as misses.
 */

import { describe, expect, it } from 'vitest'
import {
  BUDGET_EXCEPTIONS,
  STEP_BUDGETS,
  budgetFor,
  checkSteps,
  isBudgetException,
  stepRegressions,
} from '../src/cognitive/budget'

describe('OBS-001 steps per task budget', () => {
  it('keeps a budget for the core tasks', () => {
    expect(budgetFor('capture.note')).toBe(2)
    expect(budgetFor('file.note')).toBe(3)
    expect(Object.keys(STEP_BUDGETS).length).toBeGreaterThan(3)
  })

  it('separates a task with no budget from a budget of zero', () => {
    expect(budgetFor('something.new')).toBeNull()
    expect(checkSteps('something.new', 9)).toBeNull()
  })

  it('measures a task against its budget', () => {
    expect(checkSteps('capture.note', 2)).toEqual({
      task: 'capture.note',
      steps: 2,
      budget: 2,
      met: true,
      over: 0,
      exception: false,
    })
    const over = checkSteps('file.note', 5)
    expect(over?.met).toBe(false)
    expect(over?.over).toBe(2)
  })

  it('lists the exceptions with their reason', () => {
    expect(isBudgetException('account.delete')).toBe(true)
    expect(BUDGET_EXCEPTIONS['account.delete']).toContain('confirmation')
    expect(isBudgetException('capture.note')).toBe(false)
    expect(checkSteps('account.delete', 4)?.exception).toBe(true)
  })

  it('flags a task that gained a step, and only that', () => {
    const before = { 'capture.note': 2, 'file.note': 3, 'search.open': 2 }
    const after = { 'capture.note': 2, 'file.note': 4, 'search.open': 2, 'new.task': 1 }
    expect(stepRegressions(before, after)).toEqual(['file.note'])
  })
})
