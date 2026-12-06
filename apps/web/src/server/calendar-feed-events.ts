/**
 * What a calendar feed carries: upcoming exam dates, the weekly study-plan blocks projected over
 * the next 30 days, and the review due forecast.
 *
 * One builder serves both readers, so they can never drift: the owner's cookie route
 * (`/api/calendar.ics`) gets everything, and a subscribed calendar app's token route
 * (`/api/calendar.ics/[token]`) gets only the parts its owner ticked.
 *
 * Every date here is a calendar date, not an instant: an exam is a date, a plan block is a weekday,
 * and a due count belongs to the day the reader sits down. So the builder buckets by the reader's
 * day, never by UTC. `offsetMinutes` follows `Date#getTimezoneOffset()` semantics — the number the
 * client already sends as `tzOffset`, minutes to add to local time to get UTC, so Cairo in winter is
 * -120 — and 0 is the UTC day. The token route has no reader to ask (a calendar app cannot send a
 * clock), so it passes 0 and its days are UTC days; that route's header says so.
 */
import { asc, gte, sql } from 'drizzle-orm'
import { type IcsEvent } from '@learning-hub/core/ics'
import { dayKey } from '@learning-hub/core/streaks'
import { FEED_SCOPES, type FeedScope } from '@learning-hub/core/calendar-feed'
import { db } from '@/lib/db'
import { getSavedStudyPlan } from '@learning-hub/db/repos/study-plan'
import { cards } from '@learning-hub/db/schema/01-content'
import { examDates } from '@learning-hub/db/schema/04-curriculum'

/** The name a calendar app shows for the subscription. */
export const FEED_CALENDAR_NAME = 'Learning HUB — Study Plan'

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * The instant the reader's `day` starts, as a UTC `Date`: `2026-12-03` for a reader at UTC+2
 * (`offsetMinutes` -120) is `2026-12-02T22:00:00.000Z`.
 */
export function startOfLocalDay(day: string, offsetMinutes: number): Date {
  return new Date(Date.parse(`${day}T00:00:00.000Z`) + offsetMinutes * 60_000)
}

/**
 * `i` whole days after `day`, anchored at noon UTC so a daylight-saving change in the reader's zone
 * cannot move the date or the weekday.
 */
function plusDays(day: string, i: number): Date {
  return new Date(Date.parse(`${day}T12:00:00.000Z`) + i * DAY_MS)
}

export function buildCalendarEvents(
  scopes: readonly FeedScope[] = FEED_SCOPES,
  offsetMinutes = 0,
  now: Date = new Date(),
): IcsEvent[] {
  const events: IcsEvent[] = []
  const todayKey = dayKey(now, offsetMinutes)
  const today = startOfLocalDay(todayKey, offsetMinutes)
  const horizon = new Date(today.getTime() + 30 * DAY_MS)

  // 1. Exams. `examDates.date` is already a calendar date, so it is compared with the reader's
  // today, not with the UTC one.
  if (scopes.includes('exams')) {
    try {
      const exams = db
        .select({ title: examDates.title, date: examDates.date })
        .from(examDates)
        .where(gte(examDates.date, todayKey))
        .orderBy(asc(examDates.date))
        .limit(40)
        .all()
      for (const exam of exams) {
        events.push({
          date: exam.date.slice(0, 10),
          title: `Exam: ${exam.title}`,
          description: 'From your Learning HUB exam countdown.',
        })
      }
    } catch {
      /* no exams yet */
    }
  }

  // 2. Study-plan weekly blocks projected over the next 30 days. The weekday and the date come from
  // the same day, so the block for Thursday is always written on a Thursday.
  if (scopes.includes('plan')) {
    try {
      const plan = getSavedStudyPlan()
      type PlanBlock = { day: number; minutes: number; label?: string }
      const blocks =
        (plan?.plan as { blocks?: PlanBlock[] } | null)?.blocks?.filter(
          (b) => Number.isInteger(b?.day) && b.day >= 0 && b.day <= 6,
        ) ?? []
      for (let i = 0; i < 30; i++) {
        const day = plusDays(todayKey, i)
        const block = blocks.find((b) => b.day === day.getUTCDay())
        if (block) {
          events.push({
            date: day.toISOString().slice(0, 10),
            title: block.label ? `Study: ${block.label}` : 'Study session',
            description: `${block.minutes} planned minutes · Learning HUB study plan`,
          })
        }
      }
    } catch {
      /* no plan yet */
    }
  }

  // 3. Review due forecast, bucketed per day in the reader's day. `due` is an instant, so it is
  // shifted by the reader's offset before the date is taken: a review due at 23:30Z belongs to the
  // next day for a reader at UTC+2, and to this one for a reader at UTC.
  if (scopes.includes('due')) {
    try {
      const due = db.all<{ day: string; count: number }>(
        sql`SELECT strftime('%Y-%m-%d', due, ${`${-offsetMinutes} minutes`}) AS day,
                   count(*) AS count
            FROM cards
            WHERE due >= ${today.toISOString()} AND due <= ${horizon.toISOString()} AND suspended = 0
            GROUP BY day`,
      )
      void cards
      for (const row of due) {
        events.push({
          date: row.day,
          title: `${row.count} card${row.count === 1 ? '' : 's'} due`,
          description: 'FSRS-6 scheduled reviews — open Learning HUB to clear them.',
        })
      }
    } catch {
      /* cards table differences — skip the forecast */
    }
  }

  return events
}
