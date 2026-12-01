/**
 * Scheduled inbox review (spec 17.25 RLS-004).
 *
 * A weekly prompt lists unfiled items with one tap to file each. The day and time are the user's
 * choice and it is off by default. The prompt follows quiet hours: when the chosen time falls in
 * them it moves to the end of quiet hours. The list shows up to 20, oldest first. The user can
 * skip once or turn it off. The wording never guilts: the text keys carry no count of "overdue"
 * or "behind" (rule 6), and an empty inbox sends no prompt at all.
 *
 * Pure. The caller owns the clock, the stored prefs and delivery; quiet hours use the same
 * `isQuietHours` rule as every other reminder.
 */
import { isQuietHours } from '../reminders'

export const REVIEW_LIST_MAX = 20

export interface ReviewPrefs {
  /** Off by default (rule 2). */
  enabled: boolean
  /** 0 Sunday to 6 Saturday. */
  weekday: number
  /** `HH:MM`, 24 hour. */
  time: string
  /** `YYYY-MM-DD` of a week whose prompt the user skipped once (rule 5). */
  skipOnce: string | null
}

export const DEFAULT_REVIEW_PREFS: ReviewPrefs = {
  enabled: false,
  weekday: 0,
  time: '10:00',
  skipOnce: null,
}

export interface InboxReviewItem {
  id: number
  text: string
  createdAt: string
  /** True once filed to a course, accepted or discarded. Only unfiled items are listed. */
  filed: boolean
}

export interface ReviewPrompt {
  /** Up to 20, oldest first. */
  items: InboxReviewItem[]
  /** How many unfiled items there are in all, so the card can say "showing 20 of 37". */
  totalUnfiled: number
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/

/** Clamp saved prefs into valid values, falling back to the defaults field by field. */
export function normalizePrefs(input: Partial<ReviewPrefs>): ReviewPrefs {
  const d = DEFAULT_REVIEW_PREFS
  return {
    enabled: input.enabled === true,
    weekday:
      Number.isInteger(input.weekday) && input.weekday! >= 0 && input.weekday! <= 6
        ? input.weekday!
        : d.weekday,
    time: typeof input.time === 'string' && HHMM.test(input.time) ? input.time : d.time,
    skipOnce: typeof input.skipOnce === 'string' ? input.skipOnce : null,
  }
}

/** The prompt's list: the 20 oldest unfiled items. Null when there is nothing to review (no empty prompt). */
export function buildReviewPrompt(items: readonly InboxReviewItem[]): ReviewPrompt | null {
  const unfiled = items
    .filter((i) => !i.filed)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id - b.id))
  if (unfiled.length === 0) return null
  return { items: unfiled.slice(0, REVIEW_LIST_MAX), totalUnfiled: unfiled.length }
}

/** `YYYY-MM-DD` of the Sunday that starts the week containing `day`, used as the skip-once key. */
export function weekKey(day: string): string {
  const d = new Date(`${day}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() - d.getUTCDay())
  return d.toISOString().slice(0, 10)
}

export type ReviewDecision =
  | {
      send: false
      reason: 'off' | 'wrong-day' | 'skipped' | 'already-sent' | 'empty' | 'not-yet' | 'quiet-hours'
    }
  | { send: true; prompt: ReviewPrompt }

/**
 * Should the prompt go out now? `day` is the local date, `weekday` its day of week and `now` the
 * local `HH:MM`. It goes out on the chosen day at or after the chosen time, once per day (the
 * caller records `lastSentDay`). Inside quiet hours it waits: the next check after quiet hours end
 * still passes the "at or after" test, so the prompt is late rather than lost.
 */
export function decideReview(args: {
  prefs: ReviewPrefs
  day: string
  weekday: number
  now: string
  quietStart: string
  quietEnd: string
  items: readonly InboxReviewItem[]
  lastSentDay: string | null
}): ReviewDecision {
  const { prefs } = args
  if (!prefs.enabled) return { send: false, reason: 'off' }
  if (args.weekday !== prefs.weekday) return { send: false, reason: 'wrong-day' }
  if (args.lastSentDay === args.day) return { send: false, reason: 'already-sent' }
  if (prefs.skipOnce !== null && prefs.skipOnce === weekKey(args.day)) {
    return { send: false, reason: 'skipped' }
  }
  if (args.now < prefs.time) return { send: false, reason: 'not-yet' }
  if (isQuietHours(args.now, args.quietStart, args.quietEnd)) {
    return { send: false, reason: 'quiet-hours' }
  }
  const prompt = buildReviewPrompt(args.items)
  if (!prompt) return { send: false, reason: 'empty' }
  return { send: true, prompt }
}

/** When quiet hours push the prompt, the earliest time it can go: the end of quiet hours. */
export function nextAllowedTime(prefs: ReviewPrefs, quietStart: string, quietEnd: string): string {
  if (!isQuietHours(prefs.time, quietStart, quietEnd)) return prefs.time
  return quietEnd
}

/** Skip this week's prompt once (rule 5). */
export function skipThisWeek(prefs: ReviewPrefs, day: string): ReviewPrefs {
  return { ...prefs, skipOnce: weekKey(day) }
}
