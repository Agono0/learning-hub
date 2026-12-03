/**
 * @file platform-input-sweep.ts
 * @description Malformed-input sweep rules (spec 25, PLAT-1045).
 *
 * Pure, no I/O. The allowed outcomes for garbage input are a 4xx envelope error or a legitimate
 * 2xx; a 5xx or an uncaught throw is a failure (rule 2). The sweep enumerates routes rather than
 * sampling them, because the bug it catches is always in the route nobody remembered to harden
 * (rule 3). A rejected request must leave the database unchanged (rule 4).
 *
 * Conformance harness, not a feature: no shipped code imports this module, and the package build
 * excludes it. It exists to hold the spec line and apps/web/tests/malformed-input-routes.test.ts together, so a change
 * on either side fails the test that reads that file.
 */

export type SweepOutcome = 'pass' | 'fail'

/** Classify one handler result (rule 2). */
export function classifyOutcome(status: number, threw: boolean): SweepOutcome {
  if (threw) return 'fail'
  if (status >= 500) return 'fail'
  return 'pass'
}

/** The handlers that failed, by name, so a sweep reports all of them rather than the first. */
export function failedHandlers(
  results: Record<string, { status: number; threw: boolean }>,
): string[] {
  return Object.entries(results)
    .filter(([, r]) => classifyOutcome(r.status, r.threw) === 'fail')
    .map(([name]) => name)
}

/** A rejection that changed state is a failure even when it returned 4xx (rule 4). */
export function rejectsCleanly(outcome: SweepOutcome, before: string, after: string): boolean {
  return outcome === 'pass' && before === after
}

/** Every route is swept, so a new handler cannot be added silently (rule 3). */
export function sweepCovers(routes: readonly string[], swept: readonly string[]): string[] {
  return routes.filter((r) => !swept.includes(r))
}
