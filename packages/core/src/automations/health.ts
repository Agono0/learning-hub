/**
 * Automation health (spec 14.108 AFN-001/002, 14.119 AIX-001/002).
 *
 * Pure decisions, no storage: when a failing streak deserves a notice, how an error is named
 * without quoting it, how a row in the index is classified, and the order that puts trouble
 * first. The db layer feeds these the facts and writes what they decide.
 *
 * Two promises sit here on purpose:
 * - A notice never quotes a response body or an action payload (AFN-001 rule 7). The error
 *   is reduced to a CLASS, a short stable name the UI translates.
 * - The index only advises (AIX-002 rule 3). Nothing in this file pauses or edits a rule;
 *   it returns flags and the caller decides to show them.
 */

/** Consecutive failed runs before the owner is told, once per streak (AFN-001, proposal 3). */
export const FAILURE_NOTICE_THRESHOLD = 3

/** Short, stable names for why a run failed. Translated by the UI, never raw exception text. */
export type ErrorClass =
  'action_unavailable' | 'destination_gone' | 'timeout' | 'rejected' | 'permission' | 'unknown'

/**
 * Reduce a failed step's message to a class. Matching is on stable codes first (the engine
 * writes them), then on a few plain words. Anything unrecognised is `unknown`: better a
 * vague honest label than a leaked raw string.
 */
export function errorClassOf(message: string | null | undefined): ErrorClass {
  const m = (message ?? '').toLowerCase()
  if (m.includes('action_unavailable')) return 'action_unavailable'
  if (m.includes('endpoint_missing') || m.includes('destination')) return 'destination_gone'
  if (m.includes('timeout') || m.includes('timed out') || m.includes('etimedout')) return 'timeout'
  if (m.includes('403') || m.includes('401') || m.includes('forbidden') || m.includes('permission'))
    return 'permission'
  if (/\b4\d\d\b/.test(m) || m.includes('rejected') || m.includes('invalid')) return 'rejected'
  return 'unknown'
}

/** The facts a streak decision needs. */
export interface StreakFacts {
  /** Consecutive failed runs at the head of the history, since the last re-arm. */
  failures: number
  /** Stable id of the first run in the current streak (it changes when a success breaks it). */
  streakKey: string | null
  /** Streak keys that already have a notice of this kind. */
  noticed: ReadonlySet<string>
}

/**
 * One notice per streak (AFN-001 rules 1 and 4): at the threshold, and only if this streak
 * has not been told about yet. A success changes the streak key, so a healed-and-rebroken
 * rule tells its owner again.
 */
export function shouldNotifyStreak(f: StreakFacts, threshold = FAILURE_NOTICE_THRESHOLD): boolean {
  if (f.streakKey === null || f.failures < threshold) return false
  return !f.noticed.has(f.streakKey)
}

export type HealthState = 'failing' | 'paused' | 'disabled' | 'active'

/** Advisory flags (AIX-002). They never change anything. */
export type HealthFlag = 'no_runs_yet' | 'destination_gone'

export interface IndexFacts {
  id: string
  name: string
  enabled: boolean
  pausedReason: string | null
  consecutiveFailures: number
  runCount: number
  lastRunAt: number | null
  lastRunStatus: string | null
  /** True when an action points at an endpoint that no longer exists (our own objects only). */
  destinationGone: boolean
  /** True when the owner has an undismissed notice for this rule. */
  noticeOpen: boolean
}

export interface IndexRow extends IndexFacts {
  state: HealthState
  flags: HealthFlag[]
  /** Lower sorts first. Trouble rises (AIX-001 rule 1). */
  attention: number
}

/**
 * Classify one rule. A system pause for failures is `paused`; a rule failing now but still
 * enabled is `failing`; an owner-disabled rule is `disabled`. A never-run enabled rule is
 * `active` with the `no_runs_yet` flag, never a bare green "healthy" (AIX-002 rule 1).
 */
export function classifyRule(f: IndexFacts, threshold = FAILURE_NOTICE_THRESHOLD): IndexRow {
  let state: HealthState = 'active'
  if (f.pausedReason !== null) state = 'paused'
  else if (!f.enabled) state = 'disabled'
  else if (f.consecutiveFailures >= threshold) state = 'failing'
  const flags: HealthFlag[] = []
  if (f.enabled && f.runCount === 0) flags.push('no_runs_yet')
  if (f.destinationGone) flags.push('destination_gone')
  // Paused-with-failures and failing rules are the loudest; flagged-but-running next.
  const attention =
    state === 'paused' && f.pausedReason === 'failures'
      ? 0
      : state === 'failing'
        ? 1
        : state === 'paused'
          ? 2
          : flags.length > 0
            ? 3
            : state === 'disabled'
              ? 5
              : 4
  return { ...f, state, flags, attention }
}

/** Trouble first, then most recent run first, then name, so the order is stable. */
export function sortForAttention(rows: readonly IndexRow[]): IndexRow[] {
  return [...rows].sort(
    (a, b) =>
      a.attention - b.attention ||
      (b.lastRunAt ?? 0) - (a.lastRunAt ?? 0) ||
      a.name.localeCompare(b.name),
  )
}
