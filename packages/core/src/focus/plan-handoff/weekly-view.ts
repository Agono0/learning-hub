/**
 * Weekly view of what was planned versus done (spec 08 file 18, AMB-1805). Three
 * plain numbers per day, with no grade and no comparison.
 */

export interface DayNumbers {
  day: string
  plannedMinutes: number
  focusedMinutes: number
  completedBlocks: number
  /** Rule 3: sessions with no block are counted and marked. */
  unplannedMinutes: number
}

/** Rule 1 and rule 4: the three numbers, zeros on a day without a plan. */
export function dayNumbers(input: {
  day: string
  plannedMinutes: number
  sessions: { minutes: number; blockId: string | null }[]
  completedBlocks: number
}): DayNumbers {
  const planned = input.sessions.filter((session) => session.blockId !== null)
  const unplanned = input.sessions.filter((session) => session.blockId === null)
  return {
    day: input.day,
    plannedMinutes: input.plannedMinutes,
    focusedMinutes: input.sessions.reduce((sum, session) => sum + session.minutes, 0),
    completedBlocks: input.completedBlocks,
    unplannedMinutes: unplanned.reduce((sum, session) => sum + session.minutes, 0),
  }
}

/** Rule 2: no percentage, no grade, no comparison. */
export function completionPercentage(): null {
  return null
}

export function grade(): null {
  return null
}

/** Rule 3: unplanned minutes are part of the total and marked. */
export function totalIsHonest(numbers: DayNumbers): boolean {
  return numbers.focusedMinutes >= numbers.unplannedMinutes
}

/** Rule 5: the week starts on the user's chosen first day. */
export function weekStart(chosen: number, localeDefault: number): number {
  return chosen >= 0 && chosen <= 6 ? chosen : localeDefault
}
