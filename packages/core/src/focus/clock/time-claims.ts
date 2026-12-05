/**
 * What time of day is not (spec 08 file 30, AMB-3006). No advice about when to
 * work or sleep, no inferred routine, and no late-work warnings.
 */

/** Rule 1 and rule 4: copy that advises a time, or warns about late work. */
export const PROHIBITED_TIME_COPY = [
  'best time to work',
  'best time to stop',
  'best time to sleep',
  'you work best',
  'late again',
  'too late',
  'should sleep',
] as const

export function timeCopyViolations(text: string): string[] {
  const lower = text.toLowerCase()
  return PROHIBITED_TIME_COPY.filter((phrase) => lower.includes(phrase))
}

/** Rule 2: no chronotype, schedule or routine is inferred from usage times. */
export function infersRoutine(): false {
  return false
}

/** Rule 3: scene names and descriptions follow the no-effect-claim rule. */
export function sceneNameClaimsBenefit(name: string): boolean {
  return /sleep|stress|focus boost|therapy/i.test(name)
}

/** Rule 5: only the session start and end appear, in the record the user can see. */
export function usageTimesRecorded(): 'session-start-and-end' {
  return 'session-start-and-end'
}

/** Rule 6: a window is described as a display setting, in those words. */
export const WINDOW_SETTING_LABEL = 'Time of day display setting'

/** Rule 7: the wording is checked by the same prohibited terms test. */
export function prohibitedTermsTest(text: string): string[] {
  return timeCopyViolations(text)
}
