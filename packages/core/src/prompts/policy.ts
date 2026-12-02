/**
 * Prompt policy (spec 18.60 NDG-001, and the function NDG-008 names).
 *
 * One place decides whether a gentle prompt may be shown, and it answers with a reason either way, so the history
 * the reader can see and the decision the code made are the same sentence.
 *
 * The check order is the notification center's delivery order (master, mode, channel, quiet hours, cap), because a
 * prompt that reports a different reason than a notification for the same moment is a support question waiting to
 * happen. Quiet hours are the reminders module's, so 22:00 to 08:00 means one thing in the app.
 */

import { isQuietHours } from '../reminders'

export const PROMPT_TYPES = ['resume', 'highlight_review', 'goal_reached', 'break_suggest'] as const
export type PromptType = (typeof PROMPT_TYPES)[number]

export type PromptReason =
  'off' | 'focus_mode' | 'exam_mode' | 'dismissed' | 'quiet_hours' | 'daily_cap'

export interface PromptState {
  /** NDG-001: opt in. Off by default, and off shows nothing for any input. */
  enabled: boolean
  focusMode: boolean
  examMode: boolean
  /** Rule 3: dismissing a type forever hides that type and no other. */
  dismissedForever: readonly PromptType[]
  quietHours: { enabled: boolean; start: string; end: string }
  /** Rule 1: two a day. */
  cap: number
  shownToday: number
}

export interface PromptDecision {
  show: boolean
  reason?: PromptReason
}

/** The default cap the spec proposes, and the quiet hours the notification center already uses. */
export const DEFAULT_PROMPT_CAP = 2
export const DEFAULT_QUIET_HOURS = { enabled: true, start: '22:00', end: '08:00' }

/**
 * Rules 1 to 4 with the order fixed by NDG-008 case 7. Every branch returns a reason, including the one that
 * allows the prompt, so nothing is shown without a decision on record.
 */
export function shouldPrompt(type: PromptType, state: PromptState, now: Date): PromptDecision {
  if (!state.enabled) return { show: false, reason: 'off' }
  if (state.focusMode) return { show: false, reason: 'focus_mode' }
  if (state.examMode) return { show: false, reason: 'exam_mode' }
  if (state.dismissedForever.includes(type)) return { show: false, reason: 'dismissed' }
  if (state.quietHours.enabled) {
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    if (isQuietHours(hhmm, state.quietHours.start, state.quietHours.end)) {
      return { show: false, reason: 'quiet_hours' }
    }
  }
  if (state.shownToday >= state.cap) return { show: false, reason: 'daily_cap' }
  return { show: true }
}

/** NDG-008 case 2: the counter is per local day, so it returns to zero at midnight without a reset call. */
export function dayKeyOf(now: Date): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export interface PromptLedger {
  dayKey: string
  shown: number
}

/** What the caller keeps between prompts: the day and how many were shown on it. */
export function recordShown(ledger: PromptLedger, now: Date): PromptLedger {
  const dayKey = dayKeyOf(now)
  if (ledger.dayKey !== dayKey) return { dayKey, shown: 1 }
  return { dayKey, shown: ledger.shown + 1 }
}

/** The shown count for the current day, which is what the cap compares against. */
export function shownToday(ledger: PromptLedger, now: Date): number {
  return ledger.dayKey === dayKeyOf(now) ? ledger.shown : 0
}
