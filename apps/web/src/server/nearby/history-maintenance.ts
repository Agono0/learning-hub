/**
 * The sweep that keeps this device's sync history from growing without limit (spec 26, LSYN-030 and
 * folder 41 storage pressure).
 *
 * The retention rules themselves live in `@learning-hub/db` (`pruneSyncHistory`), because they are
 * storage rules and they are testable without a server. What belongs here is when they run: the
 * listener already polls the stream, so the poll is the cheapest honest moment to sweep, and a sweep
 * is a small delete of rows nobody is reading. It runs at most once per interval per process, so a
 * listener polling every few seconds does not turn into a delete every few seconds.
 *
 * A sweep never throws into the request that triggered it: retention failing is not a reason for a
 * listener poll to fail, but it must be visible, so the outcome is returned and the caller puts it
 * in its response when it ran.
 */
import * as syncRetentionRepo from '@learning-hub/db/repos/sync-retention'

/** Six hours between sweeps: far more often than anything can outgrow, far less than a poll storm. */
export const HISTORY_SWEEP_INTERVAL_MS = 6 * 60 * 60 * 1000

let lastSweepAt: number | null = null

export interface HistoryMaintenanceResult {
  ran: boolean
  /** Rows the sweep removed, when it ran. */
  deletedEvents?: number
  deletedSessions?: number
  /** What the history holds now, when the sweep ran. */
  keptEvents?: number
  keptSessions?: number
  /** Set when the sweep ran and failed; the poll it rode on still answered. */
  error?: string
}

/**
 * Runs the sweep if the interval has passed (or when `force`). `now` is injectable so a test can
 * drive the clock without waiting six hours.
 */
export function runHistoryMaintenance(
  input: { now?: number; force?: boolean } = {},
): HistoryMaintenanceResult {
  const now = input.now ?? Date.now()
  if (!input.force && lastSweepAt !== null && now - lastSweepAt < HISTORY_SWEEP_INTERVAL_MS) {
    return { ran: false }
  }
  lastSweepAt = now
  try {
    const pruned = syncRetentionRepo.pruneSyncHistory({ now })
    const report = syncRetentionRepo.syncStorageReport()
    return {
      ran: true,
      deletedEvents: pruned.events.deleted,
      deletedSessions: pruned.sessionsDeleted,
      keptEvents: report.events.count,
      keptSessions: report.sessions.count,
    }
  } catch (err) {
    return { ran: true, error: err instanceof Error ? err.message : 'history sweep failed' }
  }
}

/** Test hook: forget the last sweep time so the next call runs. */
export function resetHistoryMaintenanceClock(): void {
  lastSweepAt = null
}
