/**
 * @file budget.ts
 * @description How many steps a core task is allowed (spec 16.67 OBS-001).
 *
 * A task that takes nine taps is a task people stop doing. The budget is the number written down
 * before the screen is built, so a review can compare what shipped against what was promised, and so a
 * later change that adds a step shows up as a regression instead of a preference.
 *
 * This module is the table, the check and the regression report. It does not count taps itself: the
 * caller measures, which keeps the counting where the screen is.
 */

/** Steps allowed per core task, from the spec's proposals (rule 1). */
export const STEP_BUDGETS: Readonly<Record<string, number>> = {
  'capture.note': 2,
  'start.session': 2,
  'search.open': 2,
  'file.note': 3,
  'reschedule.card': 3,
  'account.delete': 4,
}

/** Tasks that are allowed to exceed their budget, with the reason kept beside them (rule 4). */
export const BUDGET_EXCEPTIONS: Readonly<Record<string, string>> = {
  'account.delete': 'A permanent action: the extra steps are the confirmation.',
}

/** The budget for a task, or null when nobody has set one, which is not the same as zero. */
export function budgetFor(taskId: string): number | null {
  return STEP_BUDGETS[taskId] ?? null
}

/** True when the task is a listed exception rather than a miss (rule 4). */
export function isBudgetException(taskId: string): boolean {
  return taskId in BUDGET_EXCEPTIONS
}

/** The result of measuring one task. */
export interface StepCheck {
  task: string
  steps: number
  budget: number
  /** True when the measured steps are inside the budget. */
  met: boolean
  /** How many steps over the budget, or zero when it is met. */
  over: number
  /** True when the task is a listed exception, which is reported rather than treated as a regression. */
  exception: boolean
}

/** Measures one task against its budget (rules 2 and 4); null when the task has no budget to judge. */
export function checkSteps(taskId: string, steps: number): StepCheck | null {
  const budget = budgetFor(taskId)
  if (budget === null) return null
  const over = Math.max(0, steps - budget)
  return {
    task: taskId,
    steps,
    budget,
    met: over === 0,
    over,
    exception: isBudgetException(taskId),
  }
}

/**
 * The tasks whose step count grew between two measurements (rule 3). A task that was already over its
 * budget and stayed the same is not a regression; a task that gained a step is.
 */
export function stepRegressions(
  before: Readonly<Record<string, number>>,
  after: Readonly<Record<string, number>>,
): string[] {
  return Object.keys(after)
    .filter((task) => before[task] !== undefined && after[task]! > before[task]!)
    .sort()
}
