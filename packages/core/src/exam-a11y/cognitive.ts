/**
 * ARE-124: cognitive load reductions. A hidden timer still runs and still warns at the end, one
 * question per screen remembers position, and the simplified results screen keeps the full breakdown
 * one step away (spec 24.8).
 */
/** Rule 1: hiding the clock never stops it, and the pre-start screen says so. */
export function hiddenTimer(
  remainingMs: number,
  hide: boolean,
): {
  visible: boolean
  runs: true
  warnsOnlyAtEnd: boolean
  preStartNote: string
} {
  return {
    visible: !hide,
    runs: true,
    warnsOnlyAtEnd: hide,
    preStartNote: hide ? 'The timer is hidden but enforced.' : 'The timer is shown.',
  }
}

/** Rule 1: at zero the exam still submits. */
export function autoSubmitAt(remainingMs: number): { submit: boolean; reason: string } {
  return remainingMs <= 0
    ? { submit: true, reason: 'time_expired' }
    : { submit: false, reason: 'time_remaining' }
}

/** Rule 2: paging replaces scrolling and keeps the position per question. */
export function pagedPosition(
  current: number,
  visited: readonly number[],
): {
  current: number
  restored: boolean
} {
  const last = visited.length === 0 ? current : visited[visited.length - 1]
  return { current: last, restored: last !== current }
}

/** Rule 3: the simplified screen keeps the breakdown one step away. */
export function resultsVariant(simplified: boolean): {
  shows: string[]
  breakdownStepsAway: number
} {
  return simplified
    ? { shows: ['score', 'next_step'], breakdownStepsAway: 1 }
    : { shows: ['score', 'next_step', 'breakdown', 'per_section'], breakdownStepsAway: 0 }
}
