/**
 * The correlation math behind the insights report (spec 38, LSI-803): the
 * same-day pairing sentence, the sample-size-aware confidence band, the rank
 * and outlier checks, and the one-day-shifted pair that must not disturb the
 * six existing insight ids.
 */
import { describe, expect, it } from 'vitest'
import {
  MIN_RELIABLE_N,
  alignByDate,
  computeLearningInsights,
  confidenceOf,
  directionOf,
  fisherPValue,
  insightReportLines,
  outlierSensitive,
  pearson,
  spearman,
  strengthOf,
  type DailyMetric,
  type InsightInput,
} from '../src/insights'
import { en } from '../src/i18n/catalogs/lanes/insights-method'
import { ar } from '../src/i18n/catalogs/lanes/insights-method.ar'

const days = (n: number, f: (i: number) => number | null): DailyMetric[] =>
  Array.from({ length: n }, (_, i) => ({
    date: new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10),
    value: f(i),
  }))

const empty: DailyMetric[] = []

const input = (over: Partial<InsightInput> = {}): InsightInput => ({
  sleep: empty,
  sleepQuality: empty,
  exercise: empty,
  mood: empty,
  focusMinutes: empty,
  reviews: empty,
  retention: empty,
  ...over,
})

describe('fisherPValue', () => {
  it('gives the same r a smaller p as n grows', () => {
    const small = fisherPValue(0.5, 12)!
    const large = fisherPValue(0.5, 55)!
    expect(small).toBeGreaterThan(0.05)
    expect(large).toBeLessThan(0.001)
  })

  it('needs at least four days', () => {
    expect(fisherPValue(0.9, 3)).toBeNull()
  })

  it('stays inside 0..1 at the extremes', () => {
    expect(fisherPValue(1, 20)).toBe(0)
    expect(fisherPValue(-1, 20)).toBe(0)
    expect(fisherPValue(0, 20)).toBeCloseTo(1, 3)
  })
})

describe('confidenceOf', () => {
  it('separates a strong r at n=12 from the same r at n=55', () => {
    expect(confidenceOf(0.5, 12)).toBe('moderate')
    expect(confidenceOf(0.5, 55)).toBe('high')
    expect(confidenceOf(0.5, 8)).toBe('low')
  })

  it('is low with no r, and never high below the reliable n', () => {
    expect(confidenceOf(null, 40)).toBe('low')
    expect(confidenceOf(0.9, MIN_RELIABLE_N - 1)).toBe('low')
  })
})

describe('spearman', () => {
  it('is unmoved by one extreme day where pearson is dragged down', () => {
    const x = [7, 7, 8, 8, 6, 7, 8, 7, 6, 7, 8, 7]
    const y = [0.8, 0.7, 0.9, 0.75, 0.6, 0.85, 0.7, 0.8, 0.65, 0.7, 0.8, 14]
    const plain = pearson(x, y).r!
    const rank = spearman(x, y).r!
    expect(Math.abs(rank)).toBeGreaterThan(Math.abs(plain) + 0.2)
  })

  it('shares the mean rank across ties', () => {
    expect(spearman([1, 2, 2, 3], [1, 2, 2, 3]).r).toBeCloseTo(1, 6)
  })
})

describe('outlierSensitive', () => {
  it('flags a pair one extreme day moves a long way', () => {
    expect(outlierSensitive([1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 60])).toBe(true)
  })

  it('leaves a clean series alone', () => {
    expect(outlierSensitive([1, 2, 3, 4, 5, 6], [2, 4, 6, 8, 10, 12])).toBe(false)
  })

  it('is false when there is nothing to drop', () => {
    expect(outlierSensitive([1, 2, 3], [1, 2, 3])).toBe(false)
  })
})

describe('alignByDate', () => {
  it('pairs the same date by default', () => {
    const a = days(2, (i) => i + 1)
    const b = days(2, (i) => (i + 1) * 10)
    expect(alignByDate(a, b)).toEqual([
      [1, 10],
      [2, 20],
    ])
  })

  it('pairs a day with the next day when asked for a one-day lag', () => {
    const a = days(3, (i) => i + 1)
    const b = days(3, (i) => (i + 1) * 10)
    expect(alignByDate(a, b, 1)).toEqual([
      [1, 20],
      [2, 30],
      [3, null],
    ])
  })

  it('crosses a month boundary on the calendar', () => {
    const primary = [{ date: '2026-10-31', value: 5 }]
    const secondary = [{ date: '2026-11-01', value: 7 }]
    expect(alignByDate(primary, secondary, 1)).toEqual([[5, 7]])
  })
})

describe('computeLearningInsights', () => {
  it('says how days are paired and how many pairs were tested', () => {
    const report = computeLearningInsights(input())
    // Core ships the pairing mode, not a sentence: the sentence is a catalog key the surfaces
    // translate, so an Arabic screen is never handed English as data.
    expect(report.includesNightBeforePair).toBe(false)
    expect(report.comparisonsTested).toBe(6)
    expect(report.insights.map((i) => i.id)).toEqual([
      'sleep-retention',
      'sleep-quality-retention',
      'exercise-retention',
      'mood-retention',
      'focus-reviews',
      'sleep-focus',
    ])
  })

  it('adds the lag pair as its own id and leaves the six ids and numbers alone', () => {
    const data = input({
      sleep: days(20, (i) => 6 + (i % 3)),
      retention: days(20, (i) => 0.6 + (i % 4) / 20),
    })
    const plain = computeLearningInsights(data)
    const lagged = computeLearningInsights(data, { includeNextDaySleep: true })
    expect(lagged.insights.map((i) => i.id)).toEqual([
      'sleep-retention',
      'sleep-quality-retention',
      'exercise-retention',
      'mood-retention',
      'focus-reviews',
      'sleep-focus',
      'sleep-retention-next-day',
    ])
    const byId = new Map(lagged.insights.map((i) => [i.id, i]))
    for (const before of plain.insights) {
      expect(byId.get(before.id)).toEqual(before)
    }
    expect(byId.get('sleep-retention-next-day')!.lagDays).toBe(1)
    expect(lagged.comparisonsTested).toBe(7)
    expect(lagged.includesNightBeforePair).toBe(true)
    expect(plain.includesNightBeforePair).toBe(false)
  })

  it('keeps every insight carrying the new fields', () => {
    const report = computeLearningInsights(
      input({
        sleep: days(30, (i) => 6 + (i % 5)),
        retention: days(30, (i) => 0.5 + (i % 6) / 12),
      }),
    )
    const sleep = report.insights.find((i) => i.id === 'sleep-retention')!
    expect(sleep.n).toBe(30)
    expect(sleep.pValue).not.toBeNull()
    expect(['low', 'moderate', 'high']).toContain(sleep.confidence)
    expect(sleep.rankR).not.toBeNull()
    expect(typeof sleep.outlierSensitive).toBe('boolean')
    expect(sleep.lagDays).toBe(0)
  })

  it('leaves the statement wording exactly as it was', () => {
    const report = computeLearningInsights(
      input({
        sleep: days(30, (i) => 6 + (i % 5)),
        retention: days(30, (i) => 0.4 + (i % 5) * 0.08),
      }),
    )
    const sleep = report.insights.find((i) => i.id === 'sleep-retention')!
    expect(sleep.statement).toMatch(
      /^strong positive link: days with more sleep duration tend to come with higher retention/,
    )
  })
})

describe('LSI-401 associative wording', () => {
  // Words that would turn a correlation into a claim about cause. The report may say
  // "link", "tend to", "not causation"; it may never say any of these.
  const CAUSAL = [
    /\bcauses?\b/i,
    /\bcaused\b/i,
    /\bbecause of\b/i,
    /\bleads? to\b/i,
    /\bmakes? you\b/i,
    /\bdue to\b/i,
    /\bresults? in\b/i,
    /\bproves?\b/i,
    /\beffects? of\b/i,
  ]

  const corpus = (): string[] => {
    const shapes: InsightInput[] = [
      input(),
      input({ sleep: days(2, (i) => 6 + i), retention: days(2, (i) => 0.5 + i) }),
      input({
        sleep: days(30, (i) => 6 + (i % 5)),
        retention: days(30, (i) => 0.4 + (i % 5) * 0.08),
      }),
      input({
        sleep: days(30, (i) => 8 - (i % 5)),
        retention: days(30, (i) => 0.4 + (i % 5) * 0.08),
      }),
      input({
        sleep: days(12, (i) => (i % 2 === 0 ? 6 : 7)),
        retention: days(12, (i) => (i % 2 === 0 ? 0.9 : 0.2)),
      }),
      input({
        exercise: days(20, (i) => i % 4),
        retention: days(20, () => 0.5),
      }),
    ]
    return shapes.flatMap((shape) =>
      computeLearningInsights(shape, { includeNextDaySleep: true }).insights.flatMap((i) => [
        i.statement,
        i.caveat,
      ]),
    )
  }

  it('never claims cause in a statement or a caveat', () => {
    for (const text of corpus()) {
      for (const pattern of CAUSAL) expect(text).not.toMatch(pattern)
    }
  })

  it('does not offer the correlation caveat when there is no relationship to interpret', () => {
    const report = computeLearningInsights(
      input({
        exercise: days(20, (i) => i % 4),
        retention: days(20, () => 0.5),
      }),
    )
    const flat = report.insights.find((i) => i.id === 'exercise-retention')!
    expect(flat.r).toBeNull()
    expect(flat.caveat).not.toContain('Correlation is not causation')
  })
})

describe('insightReportLines (LSI-805: the CLI prints what the app computes)', () => {
  const sample = () =>
    computeLearningInsights(
      input({
        sleep: days(20, (i) => 6 + (i % 3)),
        retention: days(20, (i) => (i % 3 === 0 ? 0.6 : i % 3 === 1 ? 0.75 : 0.9)),
        reviews: days(20, () => 12),
      }),
    )

  it('leads with the pairing sentence and the day count', () => {
    const report = sample()
    const [first, second] = insightReportLines(report)
    expect(first).toContain(en['insights.method.pairing'])
    expect(second).toContain(String(report.daysWithRetention))
  })

  it('prints every statement with its caveat and its numbers', () => {
    const report = sample()
    const text = insightReportLines(report).join('\n')
    for (const insight of report.insights) {
      expect(text).toContain(insight.statement)
      expect(text).toContain(insight.caveat)
    }
    expect(text).toContain('n=20')
    expect(text).toContain('confidence=')
  })

  it('says how many pairs were tested and repeats the method note', () => {
    const report = sample()
    const text = insightReportLines(report).join('\n')
    expect(text).toContain(`Pairs tested in this report: ${report.comparisonsTested}`)
    expect(text).toContain(en['insights.method.checks'])
  })

  it('prints the night-before exception only when the report carries that pair', () => {
    const data = input({
      sleep: days(20, (i) => 6 + (i % 3)),
      retention: days(20, (i) => 0.6 + (i % 4) / 20),
    })
    const plain = insightReportLines(computeLearningInsights(data)).join('\n')
    const lagged = insightReportLines(
      computeLearningInsights(data, { includeNextDaySleep: true }),
    ).join('\n')
    expect(plain).not.toContain(en['insights.method.pairing.nightBefore'])
    expect(lagged).toContain(en['insights.method.pairing.nightBefore'])
  })

  it('prints the note in Arabic when the terminal asks for it', () => {
    const text = insightReportLines(sample(), 'ar').join('\n')
    expect(text).toContain(ar['insights.method.pairing'])
    expect(text).toContain(ar['insights.method.checks'])
    expect(text).not.toContain(en['insights.method.pairing'])
  })

  it('marks a pair it cannot rely on as a hint and shows no number it does not have', () => {
    const report = computeLearningInsights(
      input({ sleep: days(4, () => 7), retention: days(4, (i) => 0.5 + i / 10) }),
    )
    const text = insightReportLines(report).join('\n')
    expect(text).toContain('hint: too few days to rely on')
    expect(text).toContain('r=-')
  })
})

describe('LSI-201 pearson guards', () => {
  it('ignores the tail of the longer series when the lengths differ', () => {
    const a = [1, 2, 3, 4, 5, 99, 98]
    const b = [2, 4, 6, 8, 10]
    const { r, n } = pearson(a, b)
    expect(n).toBe(5)
    expect(r).toBeCloseTo(1, 10)
  })

  it('keeps a zero as a real value and does not drop it as missing', () => {
    const a: Array<number | null> = [0, 1, 2, 3]
    const b: Array<number | null> = [0, 1, 2, null]
    const { r, n } = pearson(a, b)
    expect(n).toBe(3)
    expect(r).toBeCloseTo(1, 10)
  })

  it('refuses a coefficient when one side has zero variance', () => {
    const { r, n } = pearson([7, 7, 7, 7], [1, 2, 3, 4])
    expect(r).toBeNull()
    expect(n).toBe(4)
  })
})

describe('LSI-203 strength bands and direction', () => {
  it('reads r of 0.04 and -0.04 as no direction, and 0.06 as positive', () => {
    expect(directionOf(0.04)).toBe('none')
    expect(directionOf(-0.04)).toBe('none')
    expect(directionOf(0.06)).toBe('positive')
    expect(directionOf(-0.06)).toBe('negative')
  })

  it('treats exactly 0.05 as inside the dead zone', () => {
    expect(directionOf(0.05)).toBe('none')
    expect(directionOf(-0.05)).toBe('none')
  })

  it('places the strength cut points at 0.29, 0.3, 0.49 and 0.5, inclusive at the upper edge', () => {
    expect(strengthOf(0.29)).toBe('weak')
    expect(strengthOf(0.3)).toBe('notable')
    expect(strengthOf(0.49)).toBe('notable')
    expect(strengthOf(0.5)).toBe('strong')
    expect(strengthOf(-0.5)).toBe('strong')
    expect(strengthOf(-0.3)).toBe('notable')
  })

  it('never puts a strength word in a sentence whose direction is none', () => {
    const report = computeLearningInsights(
      input({
        sleep: days(12, (i) => 7 + ((i * 7) % 3) * 0.01),
        retention: days(12, () => 0.8),
      }),
    )
    expect(report.insights.length).toBe(6)
    for (const insight of report.insights) {
      if (insight.direction === 'none') {
        expect(insight.statement).not.toMatch(/\b(strong|notable|weak)\b/)
      }
    }
  })
})
