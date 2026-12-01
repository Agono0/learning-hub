/**
 * Starting a session from a habit (spec 08 file 33, AMB-401). One line after a
 * tick, dismissible, and never a session without a confirmation.
 */

export interface HabitStartOffer {
  habitId: number
  habitName: string
  /** Rule 2: the habit's own target duration, else the mode default. */
  minutes: number
  /** Rule 3: the user confirms. */
  confirmed: false
}

/** Rule 2: the offered length. */
export function offerLength(habitTargetMinutes: number | null, modeDefaultMinutes: number): number {
  return habitTargetMinutes ?? modeDefaultMinutes
}

/** Rules 1, 3 and 4: whether an offer appears at all. */
export function offerFor(input: {
  hasScene: boolean
  sessionRunning: boolean
  dismissedForCheckIn: boolean
  sharedView: boolean
}): boolean {
  if (!input.hasScene) return false
  if (input.sessionRunning) return false
  if (input.dismissedForCheckIn) return false
  if (input.sharedView) return false
  return true
}

export function makeOffer(input: {
  habitId: number
  habitName: string
  minutes: number
}): HabitStartOffer {
  return {
    habitId: input.habitId,
    habitName: input.habitName,
    minutes: input.minutes,
    confirmed: false,
  }
}

/** Rule 5: the session records the habit as its subject, in the user's own name. */
export function sessionSubject(habitName: string): { habitIdSubject: string } {
  return { habitIdSubject: habitName }
}

/** Rule 6: unticking does not end a session started from the habit. */
export function untickEndsSession(): false {
  return false
}

/** Rule 1: dismissing the offer keeps it away for that check in only. */
export function dismissedScope(): 'this-check-in' {
  return 'this-check-in'
}
