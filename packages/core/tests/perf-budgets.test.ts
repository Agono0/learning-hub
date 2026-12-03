/**
 * Route budgets (spec 16.40, SPD-003 rule 1). The tests here are about the three states a budget must
 * never confuse: under, over, and not measured. A check that reads a missing number as zero, or a NaN
 * as zero, reports the best possible result for the worst possible reason.
 */
import { describe, expect, it } from 'vitest'
import {
  BUDGET_TABLE,
  MEASUREMENT_MAX_AGE_DAYS,
  budgetFor,
  budgetRows,
  evaluate,
  formatKb,
  isStale,
  parseBudgetTable,
  type Measurement,
} from '../src/perf/budgets'

const measured = (kb: number, at = '2026-12-01T10:00:00.000Z'): Measurement => ({
  path: '/review',
  initialJsKb: kb,
  measuredAt: at,
  device: 'Chrome 141, production build',
  method: 'node scripts/perf-record.ts --measure',
})

const NOW = new Date('2026-12-03T00:00:00.000Z')

describe('the shipped budget table', () => {
  it('parses and gives every surface a positive budget', () => {
    expect(BUDGET_TABLE.version).toBeGreaterThan(0)
    for (const entry of BUDGET_TABLE.classes) {
      expect(entry.initialJsKb).toBeGreaterThan(0)
      expect(entry.why.length).toBeGreaterThan(20)
    }
    expect(budgetFor('study').initialJsKb).toBe(250)
  })

  it('has a default class that is in the table, so an unclassified route is still budgeted', () => {
    expect(BUDGET_TABLE.classes.map((entry) => entry.id)).toContain(BUDGET_TABLE.defaultClass)
    expect(budgetFor(BUDGET_TABLE.defaultClass).initialJsKb).toBeGreaterThan(0)
  })

  it('never claims the same route prefix for two surfaces', () => {
    const seen = new Map<string, string>()
    for (const entry of BUDGET_TABLE.classes) {
      for (const prefix of entry.prefixes) {
        const owner = seen.get(prefix)
        expect(owner, `${prefix} is claimed by ${owner} and ${entry.id}`).toBeUndefined()
        seen.set(prefix, entry.id)
      }
    }
  })

  it('lists every surface once in the rows the screen renders', () => {
    const rows = budgetRows()
    expect(rows.map((row) => row.surface)).toEqual(BUDGET_TABLE.classes.map((entry) => entry.id))
  })
})

describe('a table that would misbehave is rejected, not shipped', () => {
  const base = {
    version: 1,
    spec: 'x',
    entries: 'x',
    unit: 'KB',
    defaultClass: 'other',
    classes: [
      { id: 'other', initialJsKb: 250, why: 'the default for a route no rule names', prefixes: [] },
    ],
  }

  it('rejects a duplicated class', () => {
    expect(() =>
      parseBudgetTable({
        ...base,
        classes: [base.classes[0], { ...base.classes[0] }],
      }),
    ).toThrow(/appears twice/)
  })

  it('rejects a prefix claimed by two classes', () => {
    expect(() =>
      parseBudgetTable({
        ...base,
        classes: [
          { ...base.classes[0], prefixes: ['/review'] },
          { id: 'study', initialJsKb: 200, why: 'a surface', prefixes: ['/review'] },
        ],
      }),
    ).toThrow(/claimed by/)
  })

  it('rejects a default class that is not in the table', () => {
    expect(() => parseBudgetTable({ ...base, defaultClass: 'nope' })).toThrow(/default class/)
  })

  it('rejects a class with no budget', () => {
    expect(() =>
      parseBudgetTable({ ...base, classes: [{ ...base.classes[0], initialJsKb: 0 }] }),
    ).toThrow(/positive budget/)
  })
})

describe('evaluate', () => {
  it('reads a missing measurement as unmeasured, never as under budget', () => {
    const verdict = evaluate('study', null, NOW)
    expect(verdict.status).toBe('unmeasured')
    expect(verdict.usedKb).toBeNull()
    expect(verdict.headroomKb).toBeNull()
    expect(verdict.detail).toMatch(/Not measured/)
  })

  it('treats a NaN, a negative and an infinity as invalid rather than as a great result', () => {
    for (const kb of [Number.NaN, -1, Number.POSITIVE_INFINITY]) {
      const verdict = evaluate('study', measured(kb), NOW)
      expect(verdict.status).toBe('invalid')
      expect(verdict.usedKb).toBeNull()
    }
  })

  it('counts a measurement exactly at the budget as under it', () => {
    const verdict = evaluate('study', measured(250), NOW)
    expect(verdict.status).toBe('under')
    expect(verdict.headroomKb).toBe(0)
    expect(verdict.ratio).toBe(1)
  })

  it('reports how far over a measurement is, with a negative headroom', () => {
    const verdict = evaluate('study', measured(310.4), NOW)
    expect(verdict.status).toBe('over')
    expect(verdict.headroomKb).toBe(-60.4)
    expect(verdict.detail).toContain('60.4 KB over')
  })

  it('marks a measurement older than the stated age as stale and says the date', () => {
    const old = new Date(
      NOW.getTime() - (MEASUREMENT_MAX_AGE_DAYS + 1) * 24 * 60 * 60 * 1000,
    ).toISOString()
    const verdict = evaluate('study', measured(120, old), NOW)
    expect(verdict.stale).toBe(true)
    expect(verdict.detail).toMatch(/past the 30-day mark/)
    expect(isStale(measured(120, old), NOW)).toBe(true)
    expect(isStale(measured(120, NOW.toISOString()), NOW)).toBe(false)
  })

  it('treats an unparseable measurement date as stale', () => {
    expect(isStale(measured(120, 'not a date'), NOW)).toBe(true)
  })
})

describe('formatKb', () => {
  it('prints one decimal only when there is one', () => {
    expect(formatKb(182)).toBe('182 KB')
    expect(formatKb(182.44)).toBe('182.4 KB')
    expect(formatKb(0)).toBe('0 KB')
  })

  it('says not measured rather than printing NaN', () => {
    expect(formatKb(Number.NaN)).toBe('not measured')
  })
})
