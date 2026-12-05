/**
 * Learning HUB server: the account deletion sweep (spec 22.17, REL-1905).
 *
 * A deletion runs at its scheduled date, not when someone opens a screen, so the host that owns the
 * database sweeps for due requests. `runDueDeletions` does the work: one transaction per account, a
 * failure charged to that account alone, a paused account skipped (REL-1908), and one run record
 * with counts and no identifier.
 *
 * The sweep is hourly and does nothing when no request is due: the query is one indexed read on
 * `deletion_requests(state, scheduled_for)`. It is separate from the automation sweep because a
 * deletion must not depend on automations being wired, and because the two have nothing to say to
 * each other.
 */
import { ownerHandle, runDueDeletions } from '@learning-hub/db'

export interface DeletionRuntime {
  stop: () => void
}

/** Wire the sweep. Returns a handle to stop it (tests, shutdown). */
export function setupDeletionRuns(
  opts: {
    sweepMs?: number
    now?: () => string
    run?: typeof runDueDeletions
  } = {},
): DeletionRuntime {
  const now = opts.now ?? (() => new Date().toISOString())
  const run = opts.run ?? runDueDeletions
  const sweep = setInterval(() => {
    try {
      const summary = run({ now: now(), aliasFor: () => ownerHandle() })
      if (summary.completed > 0 || summary.failed > 0 || summary.paused > 0) {
        console.log(
          `[deletion] run ${summary.runId}: ${summary.completed} completed, ${summary.failed} failed, ${summary.paused} paused`,
        )
      }
    } catch (error) {
      console.error('[deletion] sweep failed:', error instanceof Error ? error.message : error)
    }
  }, opts.sweepMs ?? 3_600_000)
  sweep.unref()
  return { stop: () => clearInterval(sweep) }
}
