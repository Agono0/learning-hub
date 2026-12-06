/**
 * Reliability targets and error budgets (spec 22/15 REL-1701 … REL-1708).
 *
 * One target per surface, stated as a budget; a definition of what counts as an
 * outage and what does not; and what happens when a budget is spent. The point
 * is to make a release decision answerable: "this release used 80% of the sync
 * budget" is a fact, and "the app feels flaky" is not.
 */

export type Surface = 'web' | 'worker' | 'sync' | 'ai' | 'updates'

export interface ReliabilityTarget {
  readonly surface: Surface
  /** Share of requests (or sessions) that should succeed, 0-1. */
  readonly target: number
  /** The window the target is measured over, in days. */
  readonly windowDays: number
  /** What is being counted, in one sentence. */
  readonly measures: string
}

/**
 * The targets. They are proposals, and the doc says so: the numbers exist so a
 * decision can name one, not because a vendor published them.
 */
export const RELIABILITY_TARGETS: readonly ReliabilityTarget[] = [
  {
    surface: 'web',
    target: 0.999,
    windowDays: 30,
    measures: 'page loads that return a usable page',
  },
  {
    surface: 'worker',
    target: 0.999,
    windowDays: 30,
    measures: 'API requests that return a non-5xx response',
  },
  {
    surface: 'sync',
    target: 0.995,
    windowDays: 30,
    measures: 'sync pushes that land without a conflict loop',
  },
  {
    surface: 'ai',
    target: 0.98,
    windowDays: 30,
    measures: 'AI calls that return a usable answer or a manual-mode prompt',
  },
  {
    surface: 'updates',
    target: 0.995,
    windowDays: 30,
    measures: 'update checks that reach a manifest',
  },
]

export function targetFor(surface: Surface): ReliabilityTarget {
  const target = RELIABILITY_TARGETS.find((entry) => entry.surface === surface)
  if (!target) throw new Error(`No reliability target for "${surface}"`)
  return target
}

export interface BudgetWindow {
  readonly surface: Surface
  readonly total: number
  readonly failed: number
}

export interface BudgetState {
  readonly surface: Surface
  readonly target: number
  /** Failed requests the target allows in this window. */
  readonly allowance: number
  readonly used: number
  /** Share of the allowance used, 0-1 and above when overspent. */
  readonly spent: number
  readonly exhausted: boolean
}

/**
 * Spend against the budget. An allowance of zero (a perfect target) is treated
 * as one failure, because a target of 100% that allows nothing makes every
 * single failure look like a catastrophe and gets ignored.
 */
export function budgetState(window: BudgetWindow): BudgetState {
  const target = targetFor(window.surface)
  const allowance = Math.max(1, Math.round(window.total * (1 - target.target)))
  const spent = window.failed / allowance
  return {
    surface: window.surface,
    target: target.target,
    allowance,
    used: window.failed,
    spent,
    exhausted: window.failed >= allowance,
  }
}

export interface OutageDefinition {
  readonly surface: Surface
  /** A failure count or share above this is an outage, not noise. */
  readonly minFailed: number
  readonly minShare: number
  /** Minutes the condition must hold before it is called an outage. */
  readonly forMinutes: number
}

/**
 * What counts as an outage (REL-1702): enough failures, for long enough. A
 * single failed request is not an outage, and a definition that says it is gets
 * turned into noise and then ignored.
 */
export const OUTAGE_DEFINITIONS: readonly OutageDefinition[] = [
  { surface: 'web', minFailed: 20, minShare: 0.05, forMinutes: 5 },
  { surface: 'worker', minFailed: 20, minShare: 0.05, forMinutes: 5 },
  { surface: 'sync', minFailed: 10, minShare: 0.1, forMinutes: 10 },
  { surface: 'ai', minFailed: 10, minShare: 0.2, forMinutes: 10 },
  { surface: 'updates', minFailed: 5, minShare: 0.1, forMinutes: 15 },
]

export interface OutageSignal {
  readonly surface: Surface
  readonly total: number
  readonly failed: number
  readonly minutes: number
}

/** Closed reason set shared with presentation maps; new reasons require copy. */
export type OutageReason =
  'no-definition' | 'too-short' | 'too-few-failures' | 'share-below-floor' | 'definition-met'

/** Whether a signal is an outage under the definition for its surface. */
export function isOutage(signal: OutageSignal): { outage: boolean; reason: OutageReason } {
  const definition = OUTAGE_DEFINITIONS.find((entry) => entry.surface === signal.surface)
  if (!definition) return { outage: false, reason: 'no-definition' }
  if (signal.minutes < definition.forMinutes) return { outage: false, reason: 'too-short' }
  if (signal.failed < definition.minFailed) return { outage: false, reason: 'too-few-failures' }
  const share = signal.total === 0 ? 0 : signal.failed / signal.total
  if (share < definition.minShare) return { outage: false, reason: 'share-below-floor' }
  return { outage: true, reason: 'definition-met' }
}

export type BudgetAction = 'ship' | 'ship-with-caution' | 'pause-features' | 'fix-first'

export interface BudgetDecision {
  readonly action: BudgetAction
  readonly reason: string
  /** The message key a report renders. */
  readonly messageKey: string
}

/**
 * What happens when a budget is spent (REL-1705). Half spent still ships, with
 * the budget named; fully spent pauses new features on that surface until it
 * recovers; overspent by half again means fixing comes first.
 */
export function budgetAction(state: BudgetState): BudgetDecision {
  if (state.spent >= 1.5) {
    return {
      action: 'fix-first',
      reason: 'over budget by half again',
      messageKey: 'budget.fix-first',
    }
  }
  if (state.exhausted) {
    return { action: 'pause-features', reason: 'budget spent', messageKey: 'budget.pause-features' }
  }
  if (state.spent >= 0.5) {
    return {
      action: 'ship-with-caution',
      reason: 'half the budget used',
      messageKey: 'budget.caution',
    }
  }
  return { action: 'ship', reason: 'budget healthy', messageKey: 'budget.ship' }
}

export interface BudgetReportRow {
  readonly surface: Surface
  /** Words, not a bare percentage: "healthy", "half used", "spent". */
  readonly wording: string
  readonly used: number
  readonly allowance: number
}

/** The report for people who are not engineers (REL-1706). */
export function buildBudgetReport(windows: readonly BudgetWindow[]): BudgetReportRow[] {
  return windows
    .map((window) => {
      const state = budgetState(window)
      const wording = state.spent >= 1 ? 'spent' : state.spent >= 0.5 ? 'half used' : 'healthy'
      return { surface: state.surface, wording, used: state.used, allowance: state.allowance }
    })
    .sort((a, b) => b.used / b.allowance - a.used / a.allowance)
}

export interface ReleaseDecision {
  readonly version: string
  readonly surface: Surface
  /** The budget the decision relies on, quoted so it can be checked. */
  readonly budget: { used: number; allowance: number }
  readonly action: BudgetAction
  readonly decidedAt: string
}

/**
 * A release decision that names the budget it relies on (REL-1707). A decision
 * without a budget is refused: that is how "it looked fine" becomes policy.
 */
export function recordReleaseDecision(input: {
  version: string
  window: BudgetWindow
  decidedAt?: string
}): ReleaseDecision {
  const state = budgetState(input.window)
  const decision = budgetAction(state)
  return {
    version: input.version,
    surface: state.surface,
    budget: { used: state.used, allowance: state.allowance },
    action: decision.action,
    decidedAt: input.decidedAt ?? new Date().toISOString(),
  }
}

/** What the app cannot promise, stated next to the budget (REL-1708). */
export const RELIABILITY_LIMITS: readonly string[] = [
  'A local database on a device with no free space cannot be made reliable by a target.',
  'AI answers depend on a provider we do not run; manual mode is the promise, not the answer.',
  'Sync between two devices offline for longer than the retention window cannot recover what was never sent.',
  'An update cannot reach a device that never opens the app.',
]
