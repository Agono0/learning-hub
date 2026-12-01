/**
 * Overtime after the planned end (spec 08 file 17, AMB-1701). The timer counts
 * up and says so; the session never ends by itself.
 */

/** Rule 4: the display stops counting here and says so instead. */
export const OVERTIME_DISPLAY_CAP_MINUTES = 999

/** Rule 5: this long in overtime with no input earns one prompt. */
export const OVERTIME_PROMPT_MINUTES = 60

export type TimerDisplay =
  | { kind: 'countdown'; minutesLeft: number; label: null }
  | { kind: 'overtime'; minutes: number; label: 'overtime' }
  | { kind: 'capped'; label: 'over 16 hours' }

/** Rule 1 and rule 4: countdown, then overtime, then the capped label. */
export function timerDisplay(plannedMinutes: number, elapsedMinutes: number): TimerDisplay {
  const over = elapsedMinutes - plannedMinutes
  if (over < 0) return { kind: 'countdown', minutesLeft: Math.ceil(-over), label: null }
  if (over >= OVERTIME_DISPLAY_CAP_MINUTES) return { kind: 'capped', label: 'over 16 hours' }
  return { kind: 'overtime', minutes: over, label: 'overtime' }
}

/** Rule 2: overtime never ends a session. */
export function autoEndsAtZero(): false {
  return false
}

/** Rule 3: planned and actual are recorded apart. */
export function plannedAndActual(
  plannedMinutes: number,
  actualMinutes: number,
): { plannedMinutes: number; actualMinutes: number; overtimeMinutes: number } {
  return {
    plannedMinutes,
    actualMinutes,
    overtimeMinutes: Math.max(0, actualMinutes - plannedMinutes),
  }
}

/** Rule 5: one prompt after an hour of overtime with no input, and nothing if it is ignored. */
export function overtimePrompt(input: {
  overtimeMinutes: number
  idleMinutes: number
  alreadyShown: boolean
}): string | null {
  if (input.alreadyShown) return null
  if (
    input.overtimeMinutes < OVERTIME_PROMPT_MINUTES ||
    input.idleMinutes < OVERTIME_PROMPT_MINUTES
  )
    return null
  return 'Still going. Keep going, or end the session when you are ready.'
}

/** Rule 6: overtime counts toward focus time and is shown apart from planned time. */
export function statsBreakdown(minutes: { planned: number; overtime: number }): {
  focus: number
  planned: number
  overtime: number
} {
  return {
    focus: minutes.planned + minutes.overtime,
    planned: minutes.planned,
    overtime: minutes.overtime,
  }
}

/** Rule 7: no copy ever suggests the user should have stopped. */
export function judgementalCopy(text: string): boolean {
  return /should have|too long|you overdid|stop earlier/i.test(text)
}
