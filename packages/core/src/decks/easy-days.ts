/**
 * Easy days in a weekly pattern (spec 10.113 EZD-001).
 *
 * A deck can mark weekdays as lighter. The setting acts on the day the scheduler returns, never on
 * a due date already written: what is saved changes nothing that exists, only what comes next. The
 * move is bounded by the same slack the interval already allows, so a short interval with no slack
 * keeps its exact day, because an exact interval beats a lighter weekday.
 *
 * Weekdays are the learner's local weekdays. A due day is a calendar day in their zone, and the
 * same instant can be Thursday in one zone and Friday in another, so the zone is a parameter rather
 * than an assumption.
 */

/** How many days either side of the computed day a move may reach. The fuzz window's own slack. */
export const EASY_DAY_SLACK_DAYS = 2

/** 0 is Sunday, 6 is Saturday, matching `Date.getUTCDay` and every locale calendar. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface EasyDayMoveInput {
  /** The day the scheduler computed, as an ISO date or date-time. */
  dueAt: string | Date
  /** The learner's zone; the weekday is read in it. */
  timeZone: string
  /** Weekdays marked easy. An empty set means nothing moves. */
  easyDays: readonly number[]
  /** Days either side a move may reach; defaults to the fuzz slack. */
  slackDays?: number
}

export interface EasyDayMove {
  /** The day the card is actually due, as a calendar day `YYYY-MM-DD`. */
  day: string
  /** True only when the day differs from the computed one. */
  moved: boolean
  /** Why the day stands where it stands, in words the screen can show. */
  reason: 'not-easy' | 'moved' | 'no-slack' | 'no-lighter-day'
  /** Days the due day moved; 0 when it did not. */
  shift: number
}

const DAY_MS = 86_400_000

/** The calendar day and weekday of an instant in a zone, without relying on the host's zone. */
export function localDay(
  instant: string | Date,
  timeZone: string,
): { day: string; weekday: number } {
  const date = typeof instant === 'string' ? new Date(instant) : instant
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const day = `${get('year')}-${get('month')}-${get('day')}`
  // Noon UTC on that calendar day is inside the same calendar day in every zone from -11 to +12,
  // so the weekday is read from a fixed anchor rather than from the original instant.
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay()
  return { day, weekday }
}

const addDays = (day: string, days: number): string =>
  new Date(new Date(`${day}T12:00:00Z`).getTime() + days * DAY_MS).toISOString().slice(0, 10)

const cleanSlack = (value: number | undefined): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0

/**
 * Where a computed due day actually lands once the deck's easy days are applied.
 *
 * The nearest lighter day inside the slack window wins, forward before backward, because a card
 * that comes back a day later is safer than one that comes back early.
 */
export function applyEasyDays(input: EasyDayMoveInput): EasyDayMove {
  const { day, weekday } = localDay(input.dueAt, input.timeZone)
  const easy = new Set(input.easyDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))
  const slack = cleanSlack(input.slackDays ?? EASY_DAY_SLACK_DAYS)

  if (easy.size === 0 || !easy.has(weekday))
    return { day, moved: false, reason: 'not-easy', shift: 0 }
  if (slack === 0) return { day, moved: false, reason: 'no-slack', shift: 0 }
  if (easy.size >= 7) return { day, moved: false, reason: 'no-lighter-day', shift: 0 }

  // Every forward day inside the slack first, then every backward one: a card that comes back a
  // day later is safer than one that comes back early, so distance never beats direction.
  for (let shift = 1; shift <= slack; shift += 1) {
    const forward = addDays(day, shift)
    if (!easy.has(new Date(`${forward}T12:00:00Z`).getUTCDay())) {
      return { day: forward, moved: true, reason: 'moved', shift }
    }
  }
  for (let shift = 1; shift <= slack; shift += 1) {
    const backward = addDays(day, -shift)
    if (!easy.has(new Date(`${backward}T12:00:00Z`).getUTCDay())) {
      return { day: backward, moved: true, reason: 'moved', shift: -shift }
    }
  }

  return { day, moved: false, reason: 'no-lighter-day', shift: 0 }
}
