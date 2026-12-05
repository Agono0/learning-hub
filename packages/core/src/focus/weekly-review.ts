/**
 * The weekly review prompt (spec 08 AMB-904). Pure rules: when the prompt shows,
 * what the three numbers are, which question it asks, which suggestions it makes
 * and when a skip stops it for the week.
 *
 * A week with fewer than three sessions gets the short form with no suggestions
 * (rule 5). A skip records the skip and the prompt stays away for that week
 * (rule 3). Turning the review off is the caller's flag; past reviews are the
 * caller's storage and are not touched here (rule 7).
 */

/** Rule 3: the question is optional and never longer than this. */
export const QUESTION_MAX_LENGTH = 500

/** Rule 5: below this many sessions the week gets the short prompt. */
export const SHORT_WEEK_SESSIONS = 3

/** Rule 4: at most this many suggestions, and they have to say what to do. */
export const MAX_SUGGESTIONS = 2

/** Rule 1: the prompt defaults to the first day of the week at six in the evening. */
export const DEFAULT_REVIEW_MINUTE_OF_DAY = 18 * 60

/** Rule 5 of the stats rules: a total is summed in seconds and rounded once, as /metrics does. */
const MINUTE = 60

export interface ReviewSchedule {
  /** 0 is Sunday, 1 is Monday, and so on; the app passes the user's first day of the week. */
  dayOfWeek: number
  minuteOfDay: number
}

export function defaultReviewSchedule(firstDayOfWeek: number): ReviewSchedule {
  return { dayOfWeek: firstDayOfWeek, minuteOfDay: DEFAULT_REVIEW_MINUTE_OF_DAY }
}

/** Rule 1: the next time the prompt is due, at or after `now`. */
export function nextReviewAt(now: Date, schedule: ReviewSchedule): Date {
  const day = ((schedule.dayOfWeek % 7) + 7) % 7
  const candidate = new Date(now.getTime())
  candidate.setHours(Math.floor(schedule.minuteOfDay / 60), schedule.minuteOfDay % 60, 0, 0)
  const daysAhead = (day - candidate.getDay() + 7) % 7
  candidate.setDate(candidate.getDate() + daysAhead)
  if (candidate.getTime() < now.getTime()) candidate.setDate(candidate.getDate() + 7)
  return candidate
}

export interface ReviewSession {
  /** Local date key the session counts toward, `yyyy-mm-dd`. */
  day: string
  minutes: number
  /**
   * Stored focused seconds. When present the week total is summed from these and rounded once,
   * which is how `/api/metrics/focus` rounds, so the two screens print the same number.
   */
  seconds?: number
  /** The user's own focus rating for the session, 1 to 5, when they gave one. */
  rating?: number
  /** Minute of day the session started, so a suggestion can talk about the morning. */
  startMinute?: number
}

export interface WeekNumbers {
  sessions: number
  minutes: number
  /** The day with the most minutes, and the day with the fewest, both by local date. */
  bestDay: string | null
  worstDay: string | null
  /** Days that had at least one session. */
  activeDays: number
}

/** Rule 2: the three numbers, each with the counts behind it. */
export function weekNumbers(sessions: readonly ReviewSession[]): WeekNumbers {
  const byDay = new Map<string, number>()
  let totalSeconds = 0
  let rounded = 0
  for (const session of sessions) {
    if (typeof session.seconds === 'number') {
      const seconds = Math.max(0, session.seconds)
      totalSeconds += seconds
      byDay.set(session.day, (byDay.get(session.day) ?? 0) + seconds)
    } else {
      const spent = Math.max(0, Math.round(session.minutes))
      rounded += spent
      byDay.set(session.day, (byDay.get(session.day) ?? 0) + spent * MINUTE)
    }
  }
  const minutes = Math.round(totalSeconds / MINUTE) + rounded
  let bestDay: string | null = null
  let worstDay: string | null = null
  for (const [day, spent] of byDay) {
    if (bestDay === null || spent > (byDay.get(bestDay) ?? 0)) bestDay = day
    if (worstDay === null || spent < (byDay.get(worstDay) ?? 0)) worstDay = day
  }
  return { sessions: sessions.length, minutes, bestDay, worstDay, activeDays: byDay.size }
}

export interface Suggestion {
  id: 'morning' | 'evening' | 'shorter' | 'steady' | 'longer'
  /** Plain English, for the stored page. Screens render `suggestionKey(id)` through the catalog. */
  text: string
}

/** The catalog key a screen renders for a suggestion, so no typed sentence reaches the screen. */
export function suggestionKey(id: Suggestion['id']): string {
  return `focWeek.suggest.${id}`
}

/** The values the suggestion's catalog line needs: the average session length, for `shorter`. */
export function suggestionParams(
  id: Suggestion['id'],
  sessions: readonly ReviewSession[],
): Record<string, number> | undefined {
  if (id !== 'shorter') return undefined
  const numbers = weekNumbers(sessions)
  return { minutes: Math.round(numbers.sessions === 0 ? 0 : numbers.minutes / numbers.sessions) }
}

const MORNING_BEFORE = 12 * 60

/**
 * Rule 4: at most two suggestions, each one concrete and drawn from the week's own
 * numbers and ratings. Nothing is suggested for a week that is too sparse (rule 5).
 */
export function reviewSuggestions(sessions: readonly ReviewSession[]): Suggestion[] {
  if (sessions.length < SHORT_WEEK_SESSIONS) return []
  const suggestions: Suggestion[] = []
  const rated = sessions.filter(
    (session) => typeof session.rating === 'number' && session.startMinute !== undefined,
  )
  const morning = rated.filter((session) => (session.startMinute as number) < MORNING_BEFORE)
  const evening = rated.filter((session) => (session.startMinute as number) >= MORNING_BEFORE)
  const mean = (list: readonly ReviewSession[]) =>
    list.length === 0
      ? 0
      : list.reduce((sum, session) => sum + (session.rating as number), 0) / list.length

  if (morning.length > 0 && evening.length > 0) {
    const gap = mean(morning) - mean(evening)
    if (gap >= 0.5) {
      suggestions.push({
        id: 'morning',
        text: 'Move your heaviest sessions to the morning, where your ratings are highest.',
      })
    } else if (gap <= -0.5) {
      suggestions.push({
        id: 'evening',
        text: 'Move your heaviest sessions to the evening, where your ratings are highest.',
      })
    }
  }

  const numbers = weekNumbers(sessions)
  const average = numbers.sessions === 0 ? 0 : numbers.minutes / numbers.sessions
  if (average >= 60 && suggestions.length < MAX_SUGGESTIONS) {
    suggestions.push({
      id: 'shorter',
      text: `Split the ${Math.round(average)} minute sessions into two shorter ones with a break between them.`,
    })
  } else if (average > 0 && average < 15 && suggestions.length < MAX_SUGGESTIONS) {
    suggestions.push({
      id: 'longer',
      text: 'Lengthen the shortest sessions a little so the time adds up to something.',
    })
  }

  if (suggestions.length === 0) {
    suggestions.push({
      id: 'steady',
      text: 'Keep the same days next week; the week was even enough that nothing needs moving.',
    })
  }
  return suggestions.slice(0, MAX_SUGGESTIONS)
}

export interface WeeklyReview {
  /** The week this review belongs to, as the local date key of its first day. */
  week: string
  numbers: WeekNumbers
  /** Rule 5: a sparse week gets the short prompt. */
  short: boolean
  suggestions: Suggestion[]
  /** Rule 3: the question is optional; null means it is not shown. */
  question: string | null
}

/** Rule 3: a question longer than the cap is refused rather than silently cut. */
export function clampQuestion(text: string | undefined | null): string | null {
  if (text === undefined || text === null) return null
  const trimmed = text.trim()
  if (trimmed.length === 0) return null
  if (trimmed.length > QUESTION_MAX_LENGTH) return null
  return trimmed
}

/** Rules 2, 3, 4 and 5: one week's review, ready for the card. */
export function buildWeeklyReview(
  week: string,
  sessions: readonly ReviewSession[],
  question?: string | null,
): WeeklyReview {
  const numbers = weekNumbers(sessions)
  const short = numbers.sessions < SHORT_WEEK_SESSIONS
  return {
    week,
    numbers,
    short,
    suggestions: short ? [] : reviewSuggestions(sessions),
    question: clampQuestion(question),
  }
}

export interface SkipRecord {
  week: string
  /** Rule 3: a skip is kept as its own record so the week is not asked twice. */
  skipped: true
}

/** Rule 3: skipping records the skip, and the week is not asked again. */
export function shouldPrompt(
  week: string,
  skips: readonly SkipRecord[],
  completedWeeks: readonly string[],
): boolean {
  if (completedWeeks.includes(week)) return false
  return !skips.some((skip) => skip.week === week)
}

/** Rule 6: the review is stored as a page carrying its week. */
export interface ReviewPage {
  kind: 'weekly-review'
  week: string
  body: string
}

export function reviewPage(review: WeeklyReview): ReviewPage {
  const { numbers } = review
  const lines = [
    `${numbers.sessions} sessions, ${numbers.minutes} minutes over ${numbers.activeDays} days.`,
    numbers.bestDay
      ? `Best day ${numbers.bestDay}, quietest ${numbers.worstDay}.`
      : 'No sessions this week.',
  ]
  if (review.question) lines.push(review.question)
  for (const suggestion of review.suggestions) lines.push(suggestion.text)
  return { kind: 'weekly-review', week: review.week, body: lines.join('\n') }
}

/** The review's week as seven local date keys, first day first. */
export interface ReviewWeek {
  /** Local date key of the week's first day; this is `WeeklyReview.week`. */
  week: string
  /** Last day of the week, inclusive. */
  to: string
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function keyOf(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * Rule 1: which week the prompt is about, or null before the first prompt moment of the week.
 *
 * The prompt is due from the first day of the user's week at 18:00 (`schedule`), and it asks about
 * the seven days that just ended. It stays available until the next first day passes its own 18:00,
 * at which point it is about the new week behind it. `firstDayOfWeek` is 0 for Sunday .. 6 for
 * Saturday, the same as `ReviewSchedule.dayOfWeek`. Dates are local, as a session's `localDate` is.
 */
export function dueReviewWeek(now: Date, schedule: ReviewSchedule): ReviewWeek {
  const next = nextReviewAt(now, schedule)
  // The most recent prompt moment at or before `now`: one week before the next one, unless the
  // next one is exactly now.
  const latest = new Date(next.getTime())
  if (latest.getTime() > now.getTime()) latest.setDate(latest.getDate() - 7)
  const to = new Date(latest.getTime())
  to.setDate(to.getDate() - 1)
  const from = new Date(latest.getTime())
  from.setDate(from.getDate() - 7)
  return { week: keyOf(from), to: keyOf(to) }
}

/** The records the review reads, as far as it needs them. */
export interface ReviewRecordLike {
  localDate: string
  startedAt: string
  focusedSeconds: number
  rating?: number | null
}

/** Minute of day from an ISO timestamp's own clock reading, or undefined when it has none. */
export function startMinuteOf(startedAt: string): number | undefined {
  const match = /T(\d{2}):(\d{2})/.exec(startedAt)
  if (!match) return undefined
  return Number(match[1]) * 60 + Number(match[2])
}

/** Stored records in, review sessions out; `startMinute` comes from `startedAt`. */
export function sessionsFromRecords(
  records: readonly ReviewRecordLike[],
  week: ReviewWeek,
): ReviewSession[] {
  return records
    .filter((record) => record.localDate >= week.week && record.localDate <= week.to)
    .map((record) => ({
      day: record.localDate,
      minutes: record.focusedSeconds / MINUTE,
      seconds: record.focusedSeconds,
      ...(typeof record.rating === 'number' ? { rating: record.rating } : {}),
      ...(startMinuteOf(record.startedAt) !== undefined
        ? { startMinute: startMinuteOf(record.startedAt) as number }
        : {}),
    }))
}
