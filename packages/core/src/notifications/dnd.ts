/**
 * Do not disturb for a session (spec 08 file 34, AMB-3200). The app quiets
 * itself, never the phone, and still shows an error the user must act on.
 */

/** Rule 1: off by default, per session. */
export function defaultDnd(): false {
  return false
}

/** Rule 5: the setting lives only as long as the session. */
export function scope(): 'session' {
  return 'session'
}

/** Rule 2 and 4: banners and chimes are suppressed, errors become one quiet line. */
export function duringSession(input: {
  dnd: boolean
  kind: 'banner' | 'chime' | 'error'
  suppressBreakReminders: boolean
}): {
  shown: 'suppressed' | 'quiet-line' | 'normal'
} {
  if (!input.dnd) return { shown: 'normal' }
  if (input.kind === 'error') return { shown: 'quiet-line' }
  return { shown: 'suppressed' }
}

/** Rule 3 and 7: nothing outside the app is touched or claimed. */
export function touchesDeviceSettings(): false {
  return false
}

/** Rule 6 in catalog keys: the one line on the start summary, translated by the screen. */
export function summaryKey(input: { dnd: boolean; suppressBreakReminders: boolean }): string {
  if (!input.dnd) return 'focus.dnd.off'
  return input.suppressBreakReminders ? 'focus.dnd.onAll' : 'focus.dnd.on'
}

/** Rule 6: the same decision in English, for tests and copy review. */
export function summaryLine(input: { dnd: boolean; suppressBreakReminders: boolean }): string {
  if (!input.dnd) return 'Notifications stay on during this session.'
  return input.suppressBreakReminders
    ? 'This app stays quiet during this session, break reminders included.'
    : 'This app stays quiet during this session except break reminders.'
}
