/**
 * View helpers for the quarantine screen (PRM-590 to PRM-593). The state machine is in
 * `@learning-hub/core/security`; this file names what the list shows and what an action may do.
 */
import { canServe, pendingTooLong, type FileScan } from '@learning-hub/core/security/index'

export type ScanAction = 'clean' | 'blocked' | 'unscannable'

export function stateKey(state: string): string {
  return `quarantine.state.${state}`
}

/** The result actions are offered only while the file is still pending. */
export function canApplyResult(scan: Pick<FileScan, 'state'>): boolean {
  return scan.state === 'pending'
}

/** A file the screen shows as held, with the reason it cannot be opened. */
export function heldRows(scans: readonly FileScan[], _nowMs: number): FileScan[] {
  return scans.filter((s) => !canServe(s))
}

/** Pending for longer than the stuck window: the scan never reported (PRM-590 rule 6). */
export function stuckRows(scans: readonly FileScan[], nowMs: number): FileScan[] {
  return scans.filter((s) => pendingTooLong(s, nowMs))
}

/** Counts for the summary line above the list. */
export function summaryCounts(
  scans: readonly FileScan[],
  nowMs: number,
): {
  pending: number
  clean: number
  blocked: number
  unscannable: number
  stuck: number
} {
  const counts = { pending: 0, clean: 0, blocked: 0, unscannable: 0, stuck: 0 }
  for (const scan of scans) {
    counts[scan.state] += 1
    if (pendingTooLong(scan, nowMs)) counts.stuck += 1
  }
  return counts
}
