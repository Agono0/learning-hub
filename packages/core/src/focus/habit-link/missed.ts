/**
 * When a habit is missed (spec 08 file 33, AMB-403). Nothing in the focus view
 * reacts, and no copy talks about streaks or lapses.
 */

/** Rules 1 and 2: a missed habit changes nothing on screen. */
export function missedHabitEffects(): {
  sceneChange: false
  sound: false
  badge: false
  dimmed: false
} {
  return { sceneChange: false, sound: false, badge: false, dimmed: false }
}

/** Rules 1, 2 and 5: nothing about completion reaches a scene, a display or a room. */
export function completionShownInScene(): false {
  return false
}

/** Rule 3: copy that refers to a streak, a lapse or getting back on track. */
export const PROHIBITED_HABIT_COPY = [
  'streak',
  'lapse',
  'back on track',
  'fell off',
  'missed day',
] as const

export function habitCopyViolations(text: string): string[] {
  const lower = text.toLowerCase()
  return PROHIBITED_HABIT_COPY.filter((phrase) => lower.includes(phrase))
}

/** Rule 4: the attached scene is the same whether or not the habit was done. */
export function sceneSettingsIndependentOfCompletion(doneRecently: boolean): boolean {
  void doneRecently
  return true
}

/** Rule 6: the habit list the user opened is the only place a miss appears. */
export function whereMissAppears(): 'habit-list' {
  return 'habit-list'
}

/** Rule 7: the same prohibited terms test as the other statements. */
export function prohibitedTermsTest(text: string): string[] {
  return habitCopyViolations(text)
}
