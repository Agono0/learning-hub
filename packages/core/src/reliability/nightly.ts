/**
 * The nightly run is the budget's sensor (spec 22.15, REL-1704).
 *
 * The nightly covers what the merge gate cannot: the full end-to-end suite, the production build and
 * the checks that need a clean environment (rule 2). A nightly that did not run at all is recorded as
 * missing, never as passing (rule 8), and a nightly that has been red for three consecutive runs is
 * escalated in the next review with its run links (rule 4). A flaky failure routes to the quarantine
 * rules rather than being ignored (rule 5). Results are kept for a stated window and the trend is
 * read from the stored runs (rule 7).
 */

export const NIGHTLY_ESCALATE_RUNS = 3
export const NIGHTLY_RETENTION_DAYS = 90

export type NightlyState = 'passed' | 'failed' | 'missing'

export interface NightlyRun {
  readonly surface: string
  /** Null when the run never started, which is what makes it missing rather than failed. */
  readonly ranAt: string | null
  readonly state: NightlyState
  readonly runUrl?: string
}

export interface NightlyStatus {
  readonly consecutiveFailures: number
  readonly escalate: boolean
  readonly missing: number
  readonly kept: readonly NightlyRun[]
}

/** Rule 8: a run with no start time is missing. It is never quietly turned into a pass. */
export function recordNightlyRun(run: NightlyRun): NightlyRun {
  if (run.ranAt === null && run.state === 'passed') {
    throw new Error('a nightly that never ran is missing, not passed')
  }
  return run
}

/**
 * Rules 4 and 7: read the stored runs newest first, count the consecutive failures from the newest,
 * and keep only the runs inside the retention window.
 */
export function nightlyStatus(
  runs: readonly NightlyRun[],
  input: { readonly now: string; readonly windowDays?: number },
): NightlyStatus {
  const cutoff = Date.parse(input.now) - (input.windowDays ?? NIGHTLY_RETENTION_DAYS) * 86400000
  const kept = runs.filter((run) => {
    if (run.ranAt === null) return true
    const at = Date.parse(run.ranAt)
    return Number.isNaN(at) ? false : at >= cutoff
  })
  const ordered = [...kept].sort((a, b) => {
    const aAt = a.ranAt ? Date.parse(a.ranAt) : Number.POSITIVE_INFINITY
    const bAt = b.ranAt ? Date.parse(b.ranAt) : Number.POSITIVE_INFINITY
    return bAt - aAt
  })

  let consecutiveFailures = 0
  for (const run of ordered) {
    if (run.state === 'failed') consecutiveFailures += 1
    else break
  }

  return {
    consecutiveFailures,
    escalate: consecutiveFailures >= NIGHTLY_ESCALATE_RUNS,
    missing: ordered.filter((run) => run.state === 'missing').length,
    kept: ordered,
  }
}
