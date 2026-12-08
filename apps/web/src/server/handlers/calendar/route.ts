/**
 * GET /api/calendar.ics — the owner's own calendar, for the browser to download or subscribe to
 * while signed in: upcoming exam dates, the weekly study-plan blocks (next 30 days) and the review
 * due forecast (next 7 days).
 *
 * Access: requirePrincipal is the first call. Exam dates and the study plan are the owner's, so a
 * request without a session is 401; a calendar app that cannot send a cookie subscribes through a
 * token address instead (`/api/calendar.ics/[token]`, made in Settings).
 *
 * Days are the reader's days: `?tzOffset=` is the same client offset every other handler takes
 * (`tzOffsetFromQuery`), so an exam today and a review due tonight land on the reader's date.
 */
import { toICS } from '@learning-hub/core/ics'
import { FEED_SCOPES } from '@learning-hub/core/calendar-feed'
import { tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { FEED_CALENDAR_NAME, buildCalendarEvents } from '@/server/calendar-feed-events'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return new Response(
    toICS(buildCalendarEvents(FEED_SCOPES, tzOffsetFromQuery(req)), FEED_CALENDAR_NAME),
    {
      headers: {
        'content-type': 'text/calendar; charset=utf-8',
        'content-disposition': 'inline; filename="learning-hub.ics"',
        'cache-control': 'no-store',
      },
    },
  )
})
