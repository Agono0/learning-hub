/**
 * @file packages/core/tests/budgets.test.ts
 * @description Time budgets for a heavy screen (LDG-005).
 */

import { describe, expect, it } from 'vitest'
import {
  BUDGET_DEVICES,
  FIRST_PAINT_BUDGET_MS,
  INPUT_LATENCY_BUDGET_MS,
  allWithinBudget,
  budgetReport,
  evaluateBudget,
} from '../src/large/budgets'

describe('evaluateBudget', () => {
  it('passes a screen inside both budgets', () => {
    expect(
      evaluateBudget({ device: 'mid-android-6gb', firstPaintMs: 900, inputLatencyMs: 60 }),
    ).toEqual({
      device: 'mid-android-6gb',
      firstPaint: 'pass',
      inputLatency: 'pass',
      over: [],
    })
  })

  it('fails a slow first paint and names it', () => {
    const result = evaluateBudget({
      device: 'low-android-4gb',
      firstPaintMs: FIRST_PAINT_BUDGET_MS + 1,
      inputLatencyMs: 60,
    })
    expect(result.firstPaint).toBe('fail')
    expect(result.inputLatency).toBe('pass')
    expect(result.over).toEqual(['firstPaint'])
  })

  it('fails a slow input and names both when both are over', () => {
    const result = evaluateBudget({
      device: 'low-android-4gb',
      firstPaintMs: 4000,
      inputLatencyMs: INPUT_LATENCY_BUDGET_MS + 20,
    })
    expect(result.over).toEqual(['firstPaint', 'inputLatency'])
  })

  it('treats a measurement exactly on the budget as a pass', () => {
    const result = evaluateBudget({
      device: 'desktop-chromium',
      firstPaintMs: FIRST_PAINT_BUDGET_MS,
      inputLatencyMs: INPUT_LATENCY_BUDGET_MS,
    })
    expect(result.over).toEqual([])
  })
})

describe('allWithinBudget', () => {
  it('is true only when every device passed', () => {
    const good = evaluateBudget({ device: 'a', firstPaintMs: 100, inputLatencyMs: 10 })
    const bad = evaluateBudget({ device: 'b', firstPaintMs: 5000, inputLatencyMs: 10 })
    expect(allWithinBudget([good])).toBe(true)
    expect(allWithinBudget([good, bad])).toBe(false)
  })
})

describe('budgetReport', () => {
  it('reports one line per failing device', () => {
    const bad = evaluateBudget({
      device: 'low-android-4gb',
      firstPaintMs: 5000,
      inputLatencyMs: 200,
    })
    const good = evaluateBudget({
      device: 'desktop-chromium',
      firstPaintMs: 200,
      inputLatencyMs: 20,
    })
    expect(budgetReport([bad, good])).toEqual([
      'low-android-4gb: over budget on firstPaint and inputLatency',
    ])
  })
})

describe('BUDGET_DEVICES', () => {
  it('lists the devices a heavy screen is measured on', () => {
    expect(BUDGET_DEVICES).toContain('low-android-4gb')
    expect(BUDGET_DEVICES.length).toBeGreaterThanOrEqual(4)
  })
})
