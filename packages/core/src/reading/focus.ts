/**
 * Focus mode for reading (spec 18/30 PRG-006).
 *
 * Focus hides the chrome and holds notifications for the session, then puts everything back. Two things matter more
 * than the hiding: the exit is always visible on a tap or Escape, because a mode that hides its own way out is a
 * trap; and notifications are queued rather than dropped, since a badge that vanishes for an hour and never comes
 * back is worse than one that never left. The timer is optional, and the mode is ours only: it never claims to quiet
 * another app, which we cannot do.
 */

export interface FocusState {
  active: boolean
  /** Chrome the session hides, restored on exit. */
  hidden: string[]
  /** Notifications held for the session, delivered on exit. */
  queued: string[]
  /** Optional timer, in minutes; null means the session ends when the reader ends it. */
  timerMinutes: number | null
  startedAt: string | null
}

export const FOCUS_HIDDEN = ['toolbar', 'badges', 'sidebar', 'statusBar'] as const

export function startFocus(opts: { timerMinutes?: number | null; startedAt: string }): FocusState {
  return {
    active: true,
    hidden: [...FOCUS_HIDDEN],
    queued: [],
    timerMinutes: opts.timerMinutes ?? null,
    startedAt: opts.startedAt,
  }
}

/** A notification that arrives during the session waits, and is not lost. */
export function onNotification(state: FocusState, notificationId: string): FocusState {
  if (!state.active) return state
  return { ...state, queued: [...state.queued, notificationId] }
}

export interface ExitResult {
  state: FocusState
  /** Everything that was hidden, put back. */
  restored: string[]
  /** What the reader is shown after leaving: the count, and the notifications themselves. */
  deliver: string[]
  countKey: string | null
}

/** Leaving restores the chrome and delivers what was held, in the order it arrived. */
export function exitFocus(state: FocusState): ExitResult {
  return {
    state: { active: false, hidden: [], queued: [], timerMinutes: null, startedAt: null },
    restored: [...state.hidden],
    deliver: [...state.queued],
    countKey: state.queued.length > 0 ? 'l6.focus.held' : null,
  }
}

/** Escape and a tap are the same exit; the key is here so the binding is testable. */
export const EXIT_KEYS: readonly string[] = ['Escape']

export function isExitKey(key: string): boolean {
  return EXIT_KEYS.includes(key)
}

/** A timer that has run out exits on its own; without a timer it never does. */
export function timerElapsed(state: FocusState, nowIso: string): boolean {
  if (!state.active || state.timerMinutes === null || state.startedAt === null) return false
  const started = Date.parse(state.startedAt)
  const now = Date.parse(nowIso)
  if (!Number.isFinite(started) || !Number.isFinite(now)) return false
  return now - started >= state.timerMinutes * 60_000
}

/** Focus is ours alone; it never claims to quiet another app. */
export function affectsOtherApps(): false {
  return false
}
