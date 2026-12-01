/**
 * Time budgets for a heavy screen (LDG-005).
 *
 * A screen that shows thousands of rows is judged on two numbers: how long until it shows something,
 * and how long an input takes to reach the screen. Both are compared against a budget on the devices
 * the app actually supports, so a regression is a failing check rather than an opinion.
 *
 * What it does not do: it does not measure. The caller passes measured milliseconds; this module says
 * whether they pass and what to report.
 */

/** First paint budget in milliseconds (LDG-005 rule 1). */
export const FIRST_PAINT_BUDGET_MS = 1500

/** Input latency budget in milliseconds (LDG-005 rule 2). */
export const INPUT_LATENCY_BUDGET_MS = 100

/** The devices a heavy screen is measured on (LDG-005 rule 3). */
export const BUDGET_DEVICES = [
  'low-android-4gb',
  'mid-android-6gb',
  'iphone-se-2',
  'desktop-chromium',
] as const

/** One measurement on one device. */
export interface Measurement {
  device: string
  firstPaintMs: number
  inputLatencyMs: number
}

/** The verdict for one measurement. */
export interface BudgetResult {
  device: string
  firstPaint: 'pass' | 'fail'
  inputLatency: 'pass' | 'fail'
  /** The budgets that were exceeded, for a report line. */
  over: Array<'firstPaint' | 'inputLatency'>
}

/** Judge one measurement against the budgets (LDG-005 rules 1 and 2). */
export function evaluateBudget(measurement: Measurement): BudgetResult {
  const over: Array<'firstPaint' | 'inputLatency'> = []
  if (measurement.firstPaintMs > FIRST_PAINT_BUDGET_MS) over.push('firstPaint')
  if (measurement.inputLatencyMs > INPUT_LATENCY_BUDGET_MS) over.push('inputLatency')
  return {
    device: measurement.device,
    firstPaint: over.includes('firstPaint') ? 'fail' : 'pass',
    inputLatency: over.includes('inputLatency') ? 'fail' : 'pass',
    over,
  }
}

/** True when every measurement passed, which is the check a regression run asserts (rule 4). */
export function allWithinBudget(results: readonly BudgetResult[]): boolean {
  return results.every((r) => r.over.length === 0)
}

/** One line per failing device, for the report (rule 5). */
export function budgetReport(results: readonly BudgetResult[]): string[] {
  return results
    .filter((r) => r.over.length > 0)
    .map((r) => `${r.device}: over budget on ${r.over.join(' and ')}`)
}
