/**
 * How long a confirmation stays, and when it must not disappear (spec 17.44, ORB-007).
 *
 * A toast that carries an Undo is a decision the learner has to make, so WCAG 2.2.1 applies: the thing
 * that offers the choice cannot vanish while they are reading it. Before this the provider used one bare
 * `setTimeout` for every toast, so an Undo would have had 4.2 seconds and no pause on hover or focus,
 * which is not a control, it is a trap.
 *
 * These rules are pure so they can be tested with a fake clock and read without a DOM:
 *
 *  - a toast with an action lasts at least 10 seconds;
 *  - a danger toast never auto-dismisses (it is the one tone that reports a failure the learner must see);
 *  - a toast with no action may keep the short default.
 *
 * The provider owns the timer; this module owns the numbers, so the two cannot drift.
 */

/** The default lifetime of a toast that offers nothing to do. */
export const TOAST_DEFAULT_MS = 4200

/** The shortest lifetime a toast with an action may have (ORB-007 rule 3). */
export const TOAST_ACTION_MIN_MS = 10000

/** How long a toast lasts after the pointer or focus leaves it (ORB-007 rule 3). */
export const TOAST_RESTART_MS = 4000

/** The keyboard shortcut that runs the newest action toast (ORB-007 rule 5). */
export const TOAST_ACTION_SHORTCUT = 'Alt+Z'

export interface ToastDurationInput {
  /** What the caller asked for, if anything. */
  durationMs?: number
  /** True when the toast carries an action the learner can choose. */
  hasAction: boolean
  /** The tone, because a danger toast does not expire on its own. */
  tone?: 'neutral' | 'success' | 'warning' | 'danger'
}

/**
 * How long this toast may live, in milliseconds. 0 means "do not auto-dismiss" — the caller must not
 * schedule a timer at all, rather than schedule one and ignore it.
 */
export function resolveToastDuration(input: ToastDurationInput): number {
  if (input.tone === 'danger') return 0
  const asked = input.durationMs ?? TOAST_DEFAULT_MS
  if (asked <= 0) return 0
  return input.hasAction ? Math.max(asked, TOAST_ACTION_MIN_MS) : asked
}

/** True when the event is the undo shortcut: Alt+Z, whatever the layout, with no other modifiers. */
export function isActionShortcut(event: {
  key: string
  altKey: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  shiftKey?: boolean
}): boolean {
  if (!event.altKey) return false
  if (event.ctrlKey || event.metaKey || event.shiftKey) return false
  // `key` is 'z' or 'Z' depending on Shift and the layout; compare the letter, not the character.
  return event.key.toLowerCase() === 'z'
}
