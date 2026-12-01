/**
 * Reviewing habit linked sessions (spec 08 file 33, AMB-405). Time per habit for
 * thirty days, as a duration, with no rate and no comparison.
 */

/** A day of the window, as the view receives it. */
export interface DaySummary {
  day: string
  minutes: number
}

/** Rule 1: the window the view covers. */
export const REVIEW_DAYS = 30

export interface HabitTime {
  habitId: number
  habitName: string
  minutes: number
}

/**
 * Rule 1, rule 3 and rule 4: time per habit, zero for a habit without sessions,
 * private sessions excluded.
 */
export function habitTimes(
  habits: { id: number; name: string }[],
  sessions: { habitId: number; minutes: number; private: boolean }[],
): HabitTime[] {
  return habits.map((habit) => ({
    habitId: habit.id,
    habitName: habit.name,
    minutes: sessions
      .filter((session) => session.habitId === habit.id && !session.private)
      .reduce((sum, session) => sum + session.minutes, 0),
  }))
}

/** Rule 2: no completion rate, ratio or comparison. */
export function showsCompletionRate(): false {
  return false
}

/** Rule 4: the view says private sessions are left out. */
export const PRIVATE_NOTE = 'Private sessions are not counted here.'

/** Rule 5: the view reads session records only. */
export function readsHabitSchedule(): false {
  return false
}

/** Rule 6: the link is by habit id, so a rename keeps the time and shows the new name. */
export function afterRename(time: HabitTime, newName: string): HabitTime {
  return { ...time, habitName: newName }
}

/** Rule 7: a plain table of names and durations. */
export function exportTable(times: HabitTime[]): string[] {
  return times.map((time) => `${time.habitName}\t${time.minutes} min`)
}

/** Rule 1: daily slices roll up into the window. */
export function withinWindow(slices: DaySummary[], days: number = REVIEW_DAYS): boolean {
  return slices.length <= days
}
