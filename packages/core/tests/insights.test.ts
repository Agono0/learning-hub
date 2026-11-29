import { describe, expect, it } from 'vitest'
import { MIN_RELIABLE_N, computeLearningInsights, pearson, strengthOf } from '../src/insights'
import type { DailyMetric } from '../src/insights'

function series(values: Array<number | null>): DailyMetric[] {
  return values.map((value, i) => ({ date: `2026-01-${String(i + 1).padStart(2, '0')}`, value }))
}

describe('learning insights (pure correlation math)', () => {
  it('pearson returns ~1 for a perfect positive line', () => {
    const { r, n } = pearson([1, 2, 3, 4, 5], [10, 20, 30, 40, 50])
    expect(r).toBeCloseTo(1, 6)
    expect(n).toBe(5)
  })

  it('pearson returns ~-1 for a perfect inverse line', () => {
    const { r } = pearson([1, 2, 3, 4], [8, 6, 4, 2])
    expect(r).toBeCloseTo(-1, 6)
  })

  it('pairs only non-null samples and reports n', () => {
    const { r, n } = pearson([1, null, 3, 4], [2, 5, 6, 8])
    expect(n).toBe(3)
    expect(r).not.toBeNull()
  })

  it('refuses tiny samples and zero variance', () => {
    expect(pearson([1, 2], [1, 2]).r).toBeNull()
    expect(pearson([5, 5, 5, 5], [1, 2, 3, 4]).r).toBeNull()
  })

  it('detects a strong sleep→retention link in synthetic data', () => {
    // 12 days: more sleep -> higher retention
    const sleep = series([5, 6, 7, 8, 5.5, 6.5, 7.5, 8.5, 6, 7, 8, 9])
    const retention = series([0.6, 0.68, 0.75, 0.82, 0.62, 0.7, 0.78, 0.85, 0.65, 0.76, 0.83, 0.88])
    const report = computeLearningInsights({
      sleep,
      sleepQuality: series(new Array(12).fill(null)),
      exercise: series(new Array(12).fill(null)),
      mood: series(new Array(12).fill(null)),
      focusMinutes: series(new Array(12).fill(null)),
      reviews: series(new Array(12).fill(null)),
      retention,
    })
    const sleepInsight = report.insights.find((i) => i.id === 'sleep-retention')!
    expect(sleepInsight.r).toBeGreaterThan(0.9)
    expect(sleepInsight.direction).toBe('positive')
    expect(sleepInsight.statement).toContain('strong positive')
    expect(report.daysWithRetention).toBe(12)
  })

  it('labels small samples honestly', () => {
    const report = computeLearningInsights({
      sleep: series([7, 8, 9, null, null, null, null, null, null, null, null, null]),
      sleepQuality: series(new Array(12).fill(null)),
      exercise: series(new Array(12).fill(null)),
      mood: series(new Array(12).fill(null)),
      focusMinutes: series(new Array(12).fill(null)),
      reviews: series(new Array(12).fill(null)),
      retention: series([0.7, 0.8, 0.9, null, null, null, null, null, null, null, null, null]),
    })
    const insight = report.insights.find((i) => i.id === 'sleep-retention')!
    expect(insight.n).toBe(3)
    expect(insight.caveat).toContain('Only 3 days')
  })

  const nulls = (n: number) => series(new Array(n).fill(null))
  const baseInput = (over: Partial<Parameters<typeof computeLearningInsights>[0]>) => ({
    sleep: nulls(12),
    sleepQuality: nulls(12),
    exercise: nulls(12),
    mood: nulls(12),
    focusMinutes: nulls(12),
    reviews: nulls(12),
    retention: nulls(12),
    ...over,
  })

  it('strengthOf boundaries', () => {
    expect(strengthOf(0.5)).toBe('strong')
    expect(strengthOf(0.4999)).toBe('notable')
    expect(strengthOf(0.3)).toBe('notable')
    expect(strengthOf(0.2999)).toBe('weak')
    expect(strengthOf(-0.6)).toBe('strong')
  })

  it('reliable flag needs MIN_RELIABLE_N pairs and a computable r', () => {
    expect(MIN_RELIABLE_N).toBe(10)
    const mk = (n: number) =>
      computeLearningInsights(
        baseInput({
          sleep: series(
            [5, 6, 7, 8, 5.5, 6.5, 7.5, 8.5, 6, 7, null, null].map((v, i) => (i < n ? v : null)),
          ),
          retention: series(
            [0.6, 0.68, 0.75, 0.82, 0.62, 0.7, 0.78, 0.85, 0.65, 0.76, null, null].map((v, i) =>
              i < n ? v : null,
            ),
          ),
        }),
      ).insights.find((i) => i.id === 'sleep-retention')!
    expect(mk(9).n).toBe(9)
    expect(mk(9).reliable).toBe(false)
    expect(mk(10).n).toBe(10)
    expect(mk(10).reliable).toBe(true)
    expect(mk(2).reliable).toBe(false)
  })

  it('treats r of exactly zero as no direction', () => {
    // a symmetric parabola has a Pearson r of 0
    const sleep = series([1, 2, 3, 4, 5])
    const retention = series([0.4, 0.1, 0, 0.1, 0.4])
    const insight = computeLearningInsights(baseInput({ sleep, retention })).insights.find(
      (i) => i.id === 'sleep-retention',
    )!
    expect(Math.abs(insight.r!)).toBeLessThan(1e-9)
    expect(insight.direction).toBe('none')
    expect(insight.statement.startsWith('No measurable relationship')).toBe(true)
  })

  it('drops the not-causation line when r is null at n >= 10', () => {
    const insight = computeLearningInsights(
      baseInput({
        sleep: series(new Array(12).fill(7)),
        retention: series([0.6, 0.7, 0.65, 0.8, 0.75, 0.7, 0.9, 0.85, 0.6, 0.7, 0.8, 0.9]),
      }),
    ).insights.find((i) => i.id === 'sleep-retention')!
    expect(insight.r).toBeNull()
    expect(insight.n).toBe(12)
    expect(insight.caveat).toBe('No relationship to interpret at n=12.')
    expect(insight.reliable).toBe(false)
  })

  it('keeps the not-causation caveat on a computable link at n >= 10', () => {
    const sleep = series([5, 6, 7, 8, 5.5, 6.5, 7.5, 8.5, 6, 7, 8, 9])
    const retention = series([0.6, 0.68, 0.75, 0.82, 0.62, 0.7, 0.78, 0.85, 0.65, 0.76, 0.83, 0.88])
    const insight = computeLearningInsights(baseInput({ sleep, retention })).insights.find(
      (i) => i.id === 'sleep-retention',
    )!
    expect(insight.caveat).toContain('not causation')
    expect(insight.reliable).toBe(true)
  })

  it('never uses causal verbs in generated statements', () => {
    const sleep = series([5, 6, 7, 8, 5.5, 6.5, 7.5, 8.5, 6, 7, 8, 9])
    const retention = series([0.6, 0.68, 0.75, 0.82, 0.62, 0.7, 0.78, 0.85, 0.65, 0.76, 0.83, 0.88])
    const report = computeLearningInsights(baseInput({ sleep, retention }))
    for (const i of report.insights) {
      expect(i.statement).not.toMatch(/\b(cause[sd]?|improv\w*|boost\w*|leads? to|makes?)\b/i)
    }
    expect(report.insights.find((i) => i.id === 'sleep-retention')!.statement).toContain(
      'retention',
    )
    expect(report.insights.map((i) => i.statement).join(' ')).not.toContain('true retention')
  })
})
