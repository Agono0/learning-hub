/**
 * A routine that chains a few sessions (spec 08 file 33, AMB-402). At most three
 * steps, each started by hand, and no score at the end.
 */

/** Rule 1: the step ceiling. */
export const MAX_ROUTINE_STEPS = 3

/** Rule 6: a routine left this long is closed and its remaining steps dropped. */
export const ROUTINE_ABANDON_HOURS = 6

export interface RoutineStep {
  minutes: number
  sceneId: string | null
  soundId: string | null
}

/** Rule 1: a routine of at most three steps. */
export function routineValid(steps: RoutineStep[]): string[] {
  const errors: string[] = []
  if (steps.length === 0) errors.push('a routine needs at least one step')
  if (steps.length > MAX_ROUTINE_STEPS)
    errors.push(`a routine has at most ${MAX_ROUTINE_STEPS} steps`)
  for (const step of steps) {
    if (!Number.isInteger(step.minutes) || step.minutes < 1)
      errors.push('each step needs a positive length')
  }
  return errors
}

/** Rule 2 and rule 3: the next step waits for the user, with no countdown. */
export function nextStep(
  steps: RoutineStep[],
  completed: number,
): { step: RoutineStep | null; autoStart: false } {
  return { step: steps[completed] ?? null, autoStart: false }
}

/** Rule 4: skipping records nothing about why. */
export function skipStep(): { reason: null } {
  return { reason: null }
}

/** Rule 5: ending early keeps the finished sessions. */
export function endedEarly(completedSessions: number): { keptSessions: number } {
  return { keptSessions: Math.max(0, completedSessions) }
}

/** Rule 6: a routine never crosses a day; the abandon window closes it. */
export function abandoned(hoursSinceStart: number): boolean {
  return hoursSinceStart >= ROUTINE_ABANDON_HOURS
}

/** Rule 7: no score and no completion percentage. */
export function completionPercentage(): null {
  return null
}
