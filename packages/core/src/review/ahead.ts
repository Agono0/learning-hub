/**
 * Reviewing ahead of schedule (spec 10.61 SAH-001 and SAH-002).
 *
 * When the day's queue is empty a learner may pull cards due in the next few days into a session.
 * Those are real reviews: the same scheduler grades them, the same log records them, and the card's
 * date moves to wherever the grade puts it. Nothing here schedules; it decides *which* cards may be
 * borrowed and states the price of borrowing them.
 *
 * Four rules, each one a refusal this module can return:
 *  1. The offer exists only on an empty due queue. Early review that competes with due cards is a way
 *     to avoid the cards that matter.
 *  2. The window is a stated number of days, bounded at both ends. Next month is not studying ahead.
 *  3. Cards in learning steps never join. A step card is mid-conversation with today.
 *  4. Cards already due are not "ahead": they belong to the queue, and are excluded here so the two
 *     queues can never hold the same card.
 *
 * Pure: no clock, no database. Callers pass `now`, so the same input gives the same answer.
 */

/** A card as this module needs it. DB rows satisfy this structurally. */
export interface AheadCandidate {
  id: number
  /** ISO timestamp the scheduler set. */
  due: string
  suspended?: boolean | null
  buryUntil?: string | null
  /** 0 for a card in review; a positive step means the card is mid-learning. */
  learningStep: number
}

/** The bounds of the window, in days. One day is "tomorrow only"; seven is a week of borrowing. */
export const AHEAD_WINDOW_MIN_DAYS = 1
export const AHEAD_WINDOW_MAX_DAYS = 7
export const AHEAD_DEFAULT_WINDOW_DAYS = 3

const DAY_MS = 24 * 60 * 60 * 1000

export type AheadRefusal =
  /** Today's queue still has cards. */
  | 'queue_not_empty'
  /** The window is not a whole number of days inside the bounds. */
  | 'bad_window'
  /** Nothing sits in the window. */
  | 'nothing_ahead'

export interface AheadDay {
  /** UTC day key, `YYYY-MM-DD`. */
  day: string
  /** How many cards would be borrowed from that day. */
  count: number
}

export interface AheadPlan {
  ok: true
  windowDays: number
  /** The cards that would join the session, soonest first. */
  cards: AheadCandidate[]
  /** The days those cards were due on, in order, with their counts. Empty days are left out. */
  days: AheadDay[]
  /** How many days each card is being pulled forward, keyed by card id. */
  pulledBy: Record<number, number>
}

export type AheadResult = AheadPlan | { ok: false; reason: AheadRefusal }

/** UTC day key for an instant. */
export function aheadDayKey(at: Date): string {
  return at.toISOString().slice(0, 10)
}

/**
 * The exclusive end of the window: midnight UTC at the start of the day after the window's last day.
 * A window of 1 therefore covers tomorrow only, and a window of 3 covers tomorrow through the third
 * day, inclusive of every instant on that day.
 */
function endOfWindow(at: Date, dayCount: number): number {
  const start = Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate())
  return start + (dayCount + 1) * DAY_MS
}

/** The offer exists only on an empty due queue. */
export function isAheadOffered(dueCount: number): boolean {
  return dueCount === 0
}

/** Round a requested window to a whole number inside the bounds. Out-of-range values are refused, not clamped silently. */
export function isAheadWindowValid(days: number): boolean {
  return Number.isInteger(days) && days >= AHEAD_WINDOW_MIN_DAYS && days <= AHEAD_WINDOW_MAX_DAYS
}

/** Whole days between today and a card's date, floored at zero. This is the "one day shorter per day pulled" count. */
export function daysPulled(dueIso: string, now: Date): number {
  const due = Date.parse(dueIso)
  if (!Number.isFinite(due)) return 0
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const dueDay = Date.UTC(
    new Date(due).getUTCFullYear(),
    new Date(due).getUTCMonth(),
    new Date(due).getUTCDate(),
  )
  return Math.max(0, Math.round((dueDay - today) / DAY_MS))
}

/**
 * Cards that may be borrowed: due after `now`, inside the window, not suspended, not buried, and not
 * mid-learning. Soonest first, then by id so the order is stable across devices.
 */
export function selectAheadCards<T extends AheadCandidate>(
  rows: readonly T[],
  now: Date,
  windowDays: number,
): T[] {
  if (!isAheadWindowValid(windowDays)) return []
  const nowIso = now.toISOString()
  const horizon = endOfWindow(now, windowDays)
  return rows
    .filter((r) => {
      if (r.suspended) return false
      if (r.buryUntil && r.buryUntil > nowIso) return false
      if (r.learningStep > 0) return false
      if (r.due <= nowIso) return false
      return Date.parse(r.due) < horizon
    })
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.id - b.id))
}

/** The borrowed days, in order, with counts. Days with nothing in them are left out. */
export function summarizeAheadDays(cards: readonly AheadCandidate[]): AheadDay[] {
  const counts = new Map<string, number>()
  for (const card of cards) {
    const day = card.due.slice(0, 10)
    counts.set(day, (counts.get(day) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([day, count]) => ({ day, count }))
}

/**
 * Plan an ahead session. Refuses when the queue is not empty, when the window is out of bounds, or
 * when the window holds nothing.
 */
export function planAheadSession<T extends AheadCandidate>(input: {
  rows: readonly T[]
  now: Date
  windowDays: number
  dueCount: number
}): AheadResult {
  if (!isAheadOffered(input.dueCount)) return { ok: false, reason: 'queue_not_empty' }
  if (!isAheadWindowValid(input.windowDays)) return { ok: false, reason: 'bad_window' }
  const cards = selectAheadCards(input.rows, input.now, input.windowDays)
  if (cards.length === 0) return { ok: false, reason: 'nothing_ahead' }
  const pulledBy: Record<number, number> = {}
  for (const card of cards) pulledBy[card.id] = daysPulled(card.due, input.now)
  return {
    ok: true,
    windowDays: input.windowDays,
    cards,
    days: summarizeAheadDays(cards),
    pulledBy,
  }
}

/**
 * The price note's values, so the screen states the trade once and plainly: graded now, the next
 * interval counts from today, and the evidence is one day shorter for every day pulled.
 */
export function aheadPriceValues(plan: AheadPlan): {
  count: number
  windowDays: number
  shortestPull: number
  longestPull: number
} {
  const pulls = Object.values(plan.pulledBy)
  return {
    count: plan.cards.length,
    windowDays: plan.windowDays,
    shortestPull: pulls.length ? Math.min(...pulls) : 0,
    longestPull: pulls.length ? Math.max(...pulls) : 0,
  }
}
