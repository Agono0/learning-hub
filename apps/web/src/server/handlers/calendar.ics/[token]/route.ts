/**
 * GET /api/calendar.ics/:token — the calendar a phone or desktop app subscribes to.
 *
 * A calendar app cannot send a session cookie, so the address carries its own credential: 130 bits
 * of randomness, stored only as a sha256, revocable and rotatable from Settings. It reads the parts
 * of the calendar its owner ticked and nothing else.
 *
 * Days here are UTC days: a subscribed calendar app cannot send a reader's clock, so this address
 * has no `tzOffset` to pass and the builder's default (0) stands. The owner's own route does pass
 * one; see `calendar-feed-events.ts`.
 *
 * Public by design (`PUBLIC_ROUTES`): no cookie and no principal are read here, and the route never
 * consults who is asking. A malformed address, an unknown one and a revoked one answer the same
 * bytes, so the response cannot be used to learn that an address exists. Every answer is noindex
 * with no referrer, and nothing about the request is cached.
 */
import { FEED_ROBOTS, isValidFeedToken } from '@learning-hub/core/calendar-feed'
import { toICS } from '@learning-hub/core/ics'
import { findLiveFeedByToken, touchFeedLastUsed } from '@learning-hub/db/repos/calendar-feed-tokens'
import { withRoute } from '@/lib/api'
import { FEED_CALENDAR_NAME, buildCalendarEvents } from '@/server/calendar-feed-events'

export const access = { public: true, scope: 'possession' } as const

const FEED_HEADERS = {
  'x-robots-tag': FEED_ROBOTS,
  'referrer-policy': 'no-referrer',
  'cache-control': 'no-store',
}

/** The one refusal: the same status, body and headers for every address that does not resolve. */
function feedNotFound(): Response {
  return new Response('Not found', {
    status: 404,
    headers: { ...FEED_HEADERS, 'content-type': 'text/plain; charset=utf-8' },
  })
}

type Context = { params: Promise<{ token: string }> }

export const GET = withRoute(async (_req: Request, ctx: Context) => {
  const { token } = await ctx.params
  if (!isValidFeedToken(token)) return feedNotFound()
  const feed = findLiveFeedByToken(token)
  if (!feed) return feedNotFound()
  touchFeedLastUsed(feed.id)
  return new Response(toICS(buildCalendarEvents(feed.scopes), FEED_CALENDAR_NAME), {
    headers: {
      ...FEED_HEADERS,
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': 'inline; filename="learning-hub.ics"',
    },
  })
})
