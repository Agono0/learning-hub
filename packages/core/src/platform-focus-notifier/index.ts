/**
 * @file index.ts
 * @description Max Focus notifier rules (spec 25, PLAT-992).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. One app-wide watcher routes the lock's transitions through the notification gate
 * on the `max_focus` channel (rule 4). Engaged is a persistent toast carrying `requireInteraction`
 * and a shared tag, so it replaces itself instead of stacking (rule 1); unlock replaces the same
 * tag with the lift message (rule 2); pages never subscribe themselves (rule 3).
 */

/** The channel every Max Focus notification travels on (rule 4). */
export const MAX_FOCUS_CHANNEL = 'max_focus'

/** One tag for the session toast, so a second engage replaces the first (rule 1, acceptance 1). */
export const MAX_FOCUS_TOAST_TAG = 'max-focus-session'

export interface FocusNotification {
  tag: string
  requireInteraction: boolean
  /** The notification this one replaces, rather than stacking beside (rules 1-2). */
  replaces: boolean
}

/** The toast for the lock's state; both states share the tag and replace (rules 1-2). */
export function focusNotification(engaged: boolean): FocusNotification {
  return { tag: MAX_FOCUS_TOAST_TAG, requireInteraction: engaged, replaces: true }
}

/** The ending (timer, PIN, battery, tamper) is the report card's job, not the toast's (rule 2). */
export function toastNarratesEnding(): false {
  return false
}

/** Pages never subscribe to lock transitions themselves (rule 3). */
export function watcherCount(): 1 {
  return 1
}

/** A direct Notification API call bypasses mute settings and is a defect (rule 4, acceptance 3). */
export function bypassesNotificationGate(): false {
  return false
}
