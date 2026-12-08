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
import { readLegalHold } from '@learning-hub/db/repos/workspace-rules'
import { retentionPaused } from '@learning-hub/core/workspace/suspension'

/** Six hours between sweeps: far more often than anything can outgrow, far less than a poll storm. */
export const HISTORY_SWEEP_INTERVAL_MS = 6 * 60 * 60 * 1000

let lastSweepAt: number | null = null

export interface HistoryMaintenanceResult {
  ran: boolean
  /** Set when the sweep was not run because the workspace is under a legal hold (#6371). */
  skipped?: 'legal-hold'
  /** Rows the sweep removed, when it ran. */
  deletedEvents?: number
  deletedSessions?: number
  /** What the history holds now, when the sweep ran. */
  keptEvents?: number
  keptSessions?: number
  /** Set when the sweep ran and failed; the poll it rode on still answered. */
  error?: string
}

export interface HistoryPruneResult {
  skipped?: 'legal-hold'
  deletedEvents: number
  deletedSessions: number
}

/**
 * The sweep, and the one question it has to ask first (#6371).
 *
 * Sync history carries no workspace dimension, so a hold cannot be enforced inside
 * `pruneSyncHistory`: there is nothing on those rows to compare a workspace id against. What a hold
 * does say is that retention is paused while it is in force (SUS-002 rule 2), and this device does
 * know which workspace its session is pinned to, so the question is asked here, at the one place
 * both callers share, and the answer is a refusal rather than a delete.
 *
 * A caller with no workspace - a local install with no tenant - has no hold that could name this
 * device's data, so the question is not asked. A hold with an end date stops barring once that date
 * has passed; `retentionPaused` is the one that decides that, not this file.
 */
export function pruneHistoryNow(
  input: { workspaceId?: string | null; now?: number } = {},
): HistoryPruneResult {
  const now = input.now ?? Date.now()
  if (input.workspaceId && retentionPaused(readLegalHold(input.workspaceId), now))
    return { skipped: 'legal-hold', deletedEvents: 0, deletedSessions: 0 }
  const pruned = syncRetentionRepo.pruneSyncHistory({ now })
  return { deletedEvents: pruned.events.deleted, deletedSessions: pruned.sessionsDeleted }
}

/**
 * Runs the sweep if the interval has passed (or when `force`). `now` is injectable so a test can
 * drive the clock without waiting six hours.
 */
export function runHistoryMaintenance(
  input: { now?: number; force?: boolean; workspaceId?: string | null } = {},
): HistoryMaintenanceResult {
  const now = input.now ?? Date.now()
  if (!input.force && lastSweepAt !== null && now - lastSweepAt < HISTORY_SWEEP_INTERVAL_MS) {
    return { ran: false }
  }
  try {
    const pruned = pruneHistoryNow({ workspaceId: input.workspaceId, now })
    if (pruned.skipped === 'legal-hold') {
      // The clock is not moved: the sweep is still owed, and it runs on the first poll after the
      // hold is lifted rather than being postponed by six hours from a run that never happened.
      return { ran: false, skipped: 'legal-hold' }
    }
    lastSweepAt = now
    const report = syncRetentionRepo.syncStorageReport()
    return {
      ran: true,
      deletedEvents: pruned.deletedEvents,
      deletedSessions: pruned.deletedSessions,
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
