/**
 * /api/online/insights — what a publisher may see about their own items (MKT-800).
 *
 * The numbers are the install records this device keeps: one copy row per install, counted per day.
 * Small buckets are hidden rather than shown as numbers, and nothing newer than yesterday is shown,
 * so timing cannot single out a person. A publisher sees their own items only, and that is decided
 * here rather than by the caller.
 */
import {
  DELAY_MS,
  publisherScope,
  publisherSeries,
  type DailyCounts,
} from '@learning-hub/core/online/publisher-insights'
import { installsByDayForAuthor } from '@learning-hub/db/repos/community-copies'
import { listedItems } from '@learning-hub/db/repos/community-items'
import { getOnlineIdentity } from '@learning-hub/db/repos/online'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

function dayKey(time: number): string {
  return new Date(time).toISOString().slice(0, 10)
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const publisherKey = getOnlineIdentity().alias
  const now = Date.now()

  // Rule 7: only this person's items, and the check is here, not in the query string.
  const mine = listedItems(null).filter((item) => publisherScope(publisherKey, item.author))
  const perItem = installsByDayForAuthor(publisherKey)

  const series = mine.map((item) => {
    const rows: DailyCounts[] = []
    let running = 0
    for (const entry of perItem.filter((candidate) => candidate.itemId === item.id)) {
      running += entry.count
      rows.push({
        themeId: item.id,
        day: entry.day,
        installs: entry.count,
        // Updates and removals are not recorded per day on this device, so they stay at zero and
        // the masking rule reads them as "under five" rather than a number nobody measured.
        updates: 0,
        removals: 0,
        // Rule 4: distinct installs still present, which for a copy is every copy that exists.
        activeInstalls: running,
      })
    }
    return { id: item.id, kind: item.kind, series: publisherSeries(rows, item.id, now) }
  })

  return Response.json({
    ok: true,
    publisherKey,
    // Rule 3: the newest day a publisher may see, so the surface can say "up to".
    visibleUntil: dayKey(now - DELAY_MS),
    items: series,
  })
})
