/**
 * What habit linking is not (spec 08 file 33, AMB-406). No habit created from
 * history, no scene suggested, nothing started on a schedule.
 */

/** Rule 1: no habit is ever created from session history or suggested from usage times. */
export function createsHabitFromHistory(): false {
  return false
}

export function suggestsHabit(): false {
  return false
}

/** Rule 2: no scene is suggested from the time of day, the subject or past sessions. */
export function suggestsSceneForHabit(): false {
  return false
}

/** Rule 3: a due habit never starts a session by itself. */
export function startsOnSchedule(): false {
  return false
}

/** Rule 4: copy that describes the user as building a routine or improving. */
export const PROHIBITED_PROGRESS_COPY = [
  'building a routine',
  'staying consistent',
  'improving',
  'progress',
  'discipline',
] as const

export function progressCopyViolations(text: string): string[] {
  const lower = text.toLowerCase()
  return PROHIBITED_PROGRESS_COPY.filter((phrase) => lower.includes(phrase))
}

/** Rule 5: the help text says what the link is. */
export const HABIT_LINK_HELP = 'A scene you attached to a habit. It is a display shortcut you made.'

/** Rule 7: nothing about practice or religion is inferred from a name, language or timing. */
export function infersPracticeOrReligion(): false {
  return false
}
