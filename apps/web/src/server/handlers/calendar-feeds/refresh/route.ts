/**
 * POST /api/calendar-feeds/refresh (CAL-006). Fetches one feed now, parses it
 * with the core ICS parser and records the attempt (success clears the error,
 * failure counts toward the backoff). The response carries counts and the list
 * of features that were not imported, never the address or any event text.
 */
import { z } from 'zod'
import { buildFeedImportReport } from '@learning-hub/core/time-prefs/feeds'
import { parseCalendarFeed } from '@learning-hub/core/ics'
import { getFeedSecretUrl, listFeeds, recordFeedAttempt } from '@learning-hub/db/repos/time-prefs'
import { jsonError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { fetchFeedText } from '@/server/feed-fetch'

export const access = { public: false, scope: 'actor', capability: 'calendar.feeds' } as const

const schema = z.object({ id: z.string().min(1).max(64) })

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'calendar.feeds' })
  const { id } = await readJson(req, schema)
  const url = getFeedSecretUrl(id)
  if (!url) return jsonError(404, 'not-found')
  const now = new Date().toISOString()
  const got = await fetchFeedText(url)
  if (!got.ok) {
    recordFeedAttempt(id, { ok: false, error: got.error }, now)
    return Response.json({ ok: false, error: got.error, feeds: listFeeds() })
  }
  const parsed = parseCalendarFeed(got.text)
  const report = buildFeedImportReport(got.text, parsed, got.bytes)
  if (!got.text.includes('BEGIN:VCALENDAR')) {
    recordFeedAttempt(id, { ok: false, error: 'not-a-calendar' }, now)
    return Response.json({ ok: false, error: 'not-a-calendar', feeds: listFeeds() })
  }
  recordFeedAttempt(id, { ok: true }, now)
  return Response.json({ ok: true, report, feeds: listFeeds() })
})
