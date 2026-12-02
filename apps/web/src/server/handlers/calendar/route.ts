/**
 * GET /api/calendar.ics — the owner's own calendar, for the browser to download or subscribe to
 * while signed in: upcoming exam dates, the weekly study-plan blocks (next 30 days) and the review
 * due forecast (next 7 days).
 *
 * Access: requirePrincipal is the first call. Exam dates and the study plan are the owner's, so a
 * request without a session is 401; a calendar app that cannot send a cookie subscribes through a
 * token address instead (`/api/calendar.ics/[token]`, made in Settings).
 */
import { toICS } from '@learning-hub/core'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { FEED_CALENDAR_NAME, buildCalendarEvents } from '@/server/calendar-feed-events'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  return new Response(toICS(buildCalendarEvents(), FEED_CALENDAR_NAME), {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': 'inline; filename="learning-hub.ics"',
      'cache-control': 'no-store',
    },
  })
})
