import { en as l6LearningCaptureEn } from '../src/i18n/catalogs/lanes/l6-learning-capture'
import { describe, expect, it } from 'vitest'
import {
  applyPlanRuleEdit,
  completeException,
  normalizeExceptions,
  occurrenceDays,
  occursOn,
  sameExceptions,
  splitAtCap,
  weekdayOfDay,
  type PlanSeries,
  type PlanSeriesException,
} from '../src/planner/recurrence-exceptions'

/** Spec 19.8 PLN-175: a repeating block that was edited or skipped once keeps that exception. */
const SERIES: PlanSeries = {
  id: 's1',
  title: l6LearningCaptureEn['l6.data.category.statistics'],
  startDay: '2026-09-07', // a Monday
  endDay: '2026-12-28',
  weekdays: [1, 3], // Monday and Wednesday
  startMinute: 9 * 60,
  minutes: 60,
  zone: 'Africa/Cairo',
}

const skip = (occurrenceDay: string, seriesId = 's1'): PlanSeriesException => ({
  seriesId,
  occurrenceDay,
  kind: 'skipped',
})

describe('the series itself', () => {
  it('knows its weekdays and its span', () => {
    expect(weekdayOfDay('2026-09-07')).toBe(1)
    expect(occursOn(SERIES, '2026-09-07')).toBe(true)
    expect(occursOn(SERIES, '2026-09-08')).toBe(false)
    expect(occursOn(SERIES, '2026-09-06')).toBe(false)
    expect(occursOn(SERIES, '2026-12-30')).toBe(false)
  })

  it('lists the occurrences inside a range, clipped to the span', () => {
    expect(occurrenceDays(SERIES, '2026-09-01', '2026-09-14')).toEqual([
      '2026-09-07',
      '2026-09-09',
      '2026-09-14',
    ])
    expect(occurrenceDays(SERIES, '2026-12-25', '2027-01-31')).toEqual(['2026-12-28'])
  })
})

describe('what belongs to a series (rule 5)', () => {
  it('drops an exception before the start or after the end, and counts it', () => {
    const n = normalizeExceptions(SERIES, [
      skip('2026-08-31'),
      skip('2026-09-09'),
      skip('2027-01-04'),
    ])
    expect(n.kept.map((e) => e.occurrenceDay)).toEqual(['2026-09-09'])
    expect(n.droppedOutOfSpan).toBe(2)
  })

  it('drops an exception on a day the series does not occur, and counts it apart', () => {
    const n = normalizeExceptions(SERIES, [skip('2026-09-08'), skip('2026-09-09')])
    expect(n.droppedNotAnOccurrence).toBe(1)
    expect(n.kept).toHaveLength(1)
  })

  it('lets the later exception win for one occurrence and counts the replaced one', () => {
    const edit: PlanSeriesException = {
      seriesId: 's1',
      occurrenceDay: '2026-09-09',
      kind: 'edited',
      replacementDay: '2026-09-10',
      replacementStartMinute: 600,
      replacementMinutes: 45,
    }
    const n = normalizeExceptions(SERIES, [skip('2026-09-09'), edit])
    expect(n.replacedDuplicates).toBe(1)
    expect(n.kept).toEqual([edit])
  })

  it("ignores another series' exceptions without counting them", () => {
    const n = normalizeExceptions(SERIES, [skip('2026-09-09', 'other')])
    expect(n).toEqual({
      kept: [],
      droppedOutOfSpan: 0,
      droppedNotAnOccurrence: 0,
      replacedDuplicates: 0,
    })
  })
})

describe('the cap splits instead of dropping (rule 4)', () => {
  const long: PlanSeries = { ...SERIES, endDay: null, startDay: '2020-01-06', weekdays: [1] }
  const many = (n: number): PlanSeriesException[] => {
    const out: PlanSeriesException[] = []
    let d = '2020-01-06'
    for (let i = 0; i < n; i++) {
      out.push(skip(d))
      const p = new Date(`${d}T00:00:00Z`)
      p.setUTCDate(p.getUTCDate() + 7)
      d = p.toISOString().slice(0, 10)
    }
    return out
  }

  it('leaves a series at the cap whole', () => {
    const parts = splitAtCap(long, many(200))
    expect(parts).toHaveLength(1)
    expect(parts[0].exceptions).toHaveLength(200)
  })

  it('splits at 201, keeping every exception in exactly one part', () => {
    const all = many(201)
    const parts = splitAtCap(long, all)
    expect(parts).toHaveLength(2)
    expect(parts.map((p) => p.exceptions.length)).toEqual([200, 1])
    expect(parts.flatMap((p) => p.exceptions.map((e) => e.occurrenceDay))).toEqual(
      all.map((e) => e.occurrenceDay),
    )
  })

  it('splits 450 into 200, 200 and 50 with distinct ids, and the spans do not overlap', () => {
    const parts = splitAtCap(long, many(450))
    expect(parts.map((p) => p.exceptions.length)).toEqual([200, 200, 50])
    expect(parts.map((p) => p.series.id)).toEqual(['s1', 's1.1', 's1.2'])
    for (let i = 1; i < parts.length; i++) {
      const prevEnd = parts[i - 1].series.endDay as string
      expect(prevEnd < parts[i].series.startDay).toBe(true)
    }
    expect(parts[2].series.endDay).toBeNull()
    for (const p of parts) {
      for (const e of p.exceptions) {
        expect(e.seriesId).toBe(p.series.id)
        expect(occursOn(p.series, e.occurrenceDay)).toBe(true)
      }
    }
  })

  it('refuses a cap that is not a positive whole number', () => {
    expect(() => splitAtCap(long, [], 0)).toThrow(RangeError)
  })
})

describe('changing the rule under exceptions (rule 6)', () => {
  const moved: PlanSeries = { ...SERIES, weekdays: [1] } // Wednesdays dropped
  const exceptions: PlanSeriesException[] = [
    skip('2026-09-07'),
    skip('2026-09-09'),
    {
      seriesId: 's1',
      occurrenceDay: '2026-09-16',
      kind: 'edited',
      replacementDay: '2026-09-16',
      replacementStartMinute: 600,
      replacementMinutes: 30,
    },
  ]

  it('reset removes every exception and says how many of each came back', () => {
    const r = applyPlanRuleEdit(moved, exceptions, 'reset')
    expect(r.exceptions).toEqual([])
    expect(r.statement).toEqual({ key: 'pln.exc.reset', params: { skipped: 2, edited: 1 } })
  })

  it('drop removes only the exceptions that no longer land on an occurrence', () => {
    const r = applyPlanRuleEdit(moved, exceptions, 'drop')
    expect(r.exceptions.map((e) => e.occurrenceDay)).toEqual(['2026-09-07'])
    expect(r.statement).toEqual({ key: 'pln.exc.drop', params: { removed: 2, kept: 1 } })
  })

  it('keep carries an orphaned edit as a one-off and counts an orphaned skip', () => {
    const r = applyPlanRuleEdit(moved, exceptions, 'keep')
    expect(r.exceptions.map((e) => e.occurrenceDay)).toEqual(['2026-09-07'])
    expect(r.carriedAsSingles.map((e) => e.occurrenceDay)).toEqual(['2026-09-16'])
    expect(r.statement).toEqual({
      key: 'pln.exc.keep',
      params: { kept: 1, carried: 1, unmatchedSkips: 1 },
    })
  })

  it('the three choices give three different results for the same input', () => {
    const results = (['keep', 'drop', 'reset'] as const).map((c) =>
      JSON.stringify(applyPlanRuleEdit(moved, exceptions, c)),
    )
    expect(new Set(results).size).toBe(3)
  })
})

describe('comparing exception sets', () => {
  it('completes an edit from the series so a file that states everything compares equal', () => {
    const bare: PlanSeriesException = {
      seriesId: 's1',
      occurrenceDay: '2026-09-09',
      kind: 'edited',
    }
    expect(completeException(SERIES, bare)).toEqual({
      seriesId: 's1',
      occurrenceDay: '2026-09-09',
      kind: 'edited',
      replacementDay: '2026-09-09',
      replacementStartMinute: 540,
      replacementMinutes: 60,
    })
    expect(completeException(SERIES, skip('2026-09-09'))).toEqual(skip('2026-09-09'))
  })

  it('ignores order and tells a skip from an edit', () => {
    expect(
      sameExceptions(
        [skip('2026-09-07'), skip('2026-09-09')],
        [skip('2026-09-09'), skip('2026-09-07')],
      ),
    ).toBe(true)
    expect(sameExceptions([skip('2026-09-07')], [skip('2026-09-09')])).toBe(false)
    expect(
      sameExceptions(
        [skip('2026-09-07')],
        [
          completeException(SERIES, {
            seriesId: 's1',
            occurrenceDay: '2026-09-07',
            kind: 'edited',
          }),
        ],
      ),
    ).toBe(false)
  })
})
