/**
 * @file index.ts
 * @description Code runner stop semantics (spec 25, PLAT-1039).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Stopping terminates the worker and a timeout terminates it the same way, but the
 * two report different reasons (rule 2). A terminated run never reports completion, so the result
 * follows the worker's actual end state (rule 3), and the next run starts with a fresh worker so no
 * state leaks between runs (rule 5).
 */

export type RunEnd = 'stopped' | 'timeout' | 'completed'

/** The reason a terminated run reports (rule 2). */
export function endReason(kind: 'stop' | 'timeout'): RunEnd {
  return kind === 'stop' ? 'stopped' : 'timeout'
}

/** A terminated worker is never live after the stop resolves (rule 1). */
export function leavesWorkerLive(end: RunEnd): boolean {
  return end === 'completed'
}

/** Completion is reported only for a run that ended by completing (rule 3). */
export function reportsCompletion(end: RunEnd): boolean {
  return end === 'completed'
}

/** A timeout is reported as a timeout, never as a stop or a success (rule 2). */
export function reportsSuccess(end: RunEnd): boolean {
  return end === 'completed'
}

/** The next run gets a fresh worker (rule 5). */
export function reusesWorkerAfter(end: RunEnd): false {
  void end
  return false
}
