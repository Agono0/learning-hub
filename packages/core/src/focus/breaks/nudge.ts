/**
 * The nudge, and how quiet it is (spec 08 file 25, AMB-2501). Four forms, a
 * silent default, one reminder per boundary, and one snooze.
 */

export type NudgeForm = 'chime' | 'scene' | 'banner' | 'chime-and-banner'

/** Rule 2: the default never interrupts a quiet room by sound. */
export const DEFAULT_NUDGE_FORM: NudgeForm = 'scene'

/** Rule 5: one snooze per boundary. */
export const SNOOZE_MINUTES = 5

/** Rule 1: the four forms the user can choose. */
export const NUDGE_FORMS: NudgeForm[] = ['chime', 'scene', 'banner', 'chime-and-banner']

/** Rules 2 and 3: one reminder per boundary, and none at all under a strict lock. */
export function reminderAt(input: {
  form: NudgeForm
  strictLockActive: boolean
  alreadyRemindedThisBoundary: boolean
}): { sound: boolean; banner: boolean; sceneChange: boolean } | null {
  if (input.strictLockActive) return null
  if (input.alreadyRemindedThisBoundary) return null
  return {
    sound: input.form === 'chime' || input.form === 'chime-and-banner',
    banner: input.form === 'banner' || input.form === 'chime-and-banner',
    sceneChange: input.form === 'scene',
  }
}

/** Rule 4: ignoring a reminder never raises a second one or changes the scene again. */
export function afterIgnored(): { repeats: false; escalates: false; changesScene: false } {
  return { repeats: false, escalates: false, changesScene: false }
}

/** Rule 5: snooze is offered once per boundary. */
export function snooze(input: { alreadySnoozedThisBoundary: boolean }): {
  offered: boolean
  minutes: number
} {
  return { offered: !input.alreadySnoozedThisBoundary, minutes: SNOOZE_MINUTES }
}

/** Rule 6: one polite announcement and a keyboard dismissible banner. */
export function announcement(): { screenReaderTimes: 1; polite: true; keyboardDismiss: true } {
  return { screenReaderTimes: 1, polite: true, keyboardDismiss: true }
}
