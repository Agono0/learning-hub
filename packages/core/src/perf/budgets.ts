/**
 * Performance budgets (spec 16.04 PRF-011).
 *
 * Every row names its metric, surface, target, percentile, device class,
 * method and the test that enforces it. A budget is enforced in CI, enforced
 * on a nightly device run, or unenforced with an owner. A budget without a
 * device class is meaningless, so a row without one is refused. A regression
 * over 10 percent of the target fails the build; between 5 and 10 percent it
 * warns with the diff.
 *
 * Pure: the table is data and the verdict is arithmetic.
 */

export type Enforcement = 'ci' | 'nightly-device' | 'unenforced'
export type DeviceClass = 'reference-laptop' | 'mid-android' | 'low-android' | 'iphone'

export interface Budget {
  metric: string
  surface: string
  target: number
  unit: 'ms' | 'kb' | 'count' | 'fps'
  percentile: 50 | 75 | 95 | 99
  device: DeviceClass
  method: string
  enforcingTest: string
  enforcement: Enforcement
  /** Required only when the budget is unenforced. */
  owner?: string
}

export const FAIL_RATIO = 0.1
export const WARN_RATIO = 0.05

export const BUDGETS: readonly Budget[] = [
  {
    metric: 'editor keystroke to paint',
    surface: 'editor',
    target: 50,
    unit: 'ms',
    percentile: 95,
    device: 'reference-laptop',
    method: 'synthetic typing of 200 characters into a 5,000 block page',
    enforcingTest: 'packages/core/bench/editor.bench.ts',
    enforcement: 'ci',
  },
  {
    metric: 'page open to first block painted',
    surface: 'web app',
    target: 400,
    unit: 'ms',
    percentile: 75,
    device: 'mid-android',
    method: 'cold open of a 1,000 block page over 4G',
    enforcingTest: 'apps/web/tests/perf-open.test.ts',
    enforcement: 'nightly-device',
  },
  {
    metric: 'initial bundle size',
    surface: 'web app',
    target: 250,
    unit: 'kb',
    percentile: 50,
    device: 'reference-laptop',
    method: 'gzipped first load of the app route',
    enforcingTest: 'apps/web/tests/bundle-size.test.ts',
    enforcement: 'ci',
  },
]

export type RowCheck =
  { ok: true } | { ok: false; refused: 'missing-device' | 'missing-owner' | 'missing-test' }

/** A row must name a device class, a test, and an owner when it is unenforced. */
export function checkBudget(row: Budget): RowCheck {
  if (!row.device) return { ok: false, refused: 'missing-device' }
  if (row.enforcingTest.trim() === '') return { ok: false, refused: 'missing-test' }
  if (row.enforcement === 'unenforced' && !row.owner) return { ok: false, refused: 'missing-owner' }
  return { ok: true }
}

export type Verdict = 'pass' | 'warn' | 'fail'

export interface Comparison {
  verdict: Verdict
  /** How far over the target, as a ratio. Negative means faster or smaller. */
  over: number
}

/** Over 10 percent fails the build; between 5 and 10 percent warns with the diff. */
export function compare(budget: Budget, measured: number): Comparison {
  const over = (measured - budget.target) / budget.target
  const EPS = 1e-9
  if (over > FAIL_RATIO + EPS) return { verdict: 'fail', over }
  if (over > WARN_RATIO + EPS) return { verdict: 'warn', over }
  return { verdict: 'pass', over }
}

/** The table the developer page renders: each row with its last result. */
export function budgetReport(
  rows: readonly Budget[],
  last: Readonly<Record<string, number>>,
): { metric: string; verdict: Verdict | 'unknown' }[] {
  return rows.map((row) => {
    const measured = last[row.metric]
    return {
      metric: row.metric,
      verdict: measured === undefined ? 'unknown' : compare(row, measured).verdict,
    }
  })
}
