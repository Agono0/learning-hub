/**
 * GET /api/widgets/snapshot?surface=home|lock[&theme=light|dark][&lastRefreshAt=ms][&backgrounded=1]
 * : the snapshot a home screen or lock screen widget draws from (spec 16.02 MOB-007).
 *
 * The widget process never makes a network call of its own; the app calls this when it goes to the
 * background and at most every fifteen minutes, stores the answer, and the widget reads the stored
 * copy. `refresh` says whether this call was due under that rule, so a caller that asked too soon
 * can tell. The home surface shows today's due count, the next review time and a start action; the
 * lock surface shows the due count only, with no next time, no deck name and no page title. A
 * snapshot older than 24 hours renders a last-updated line instead of a count.
 *
 * The count is the review queue as it stands now (cards due now, paused decks left out), the same
 * queue the review screen opens. The signed-in caller is the only reader.
 */
import { z } from 'zod'
import { dueQueue } from '@learning-hub/db/repos/fsrs'
import {
  REFRESH_INTERVAL_MS,
  STALE_AFTER_MS,
  lockScreenSafe,
  renderWidget,
  shouldRefresh,
  tapTarget,
  themeFor,
  type WidgetSnapshot,
} from '@learning-hub/core/widgets/snapshot'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const query = z.object({
  surface: z.enum(['home', 'lock']).default('home'),
  theme: z.enum(['light', 'dark']).default('light'),
  lastRefreshAt: z.coerce.number().int().nonnegative().optional(),
  backgrounded: z.enum(['0', '1']).default('0'),
})

/** Cards looked at for the count. The queue itself is capped, so the count stops here too. */
const COUNT_LIMIT = 500

export const GET = withRoute(async (req: Request) => {
  const principal = await requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, query)
  const now = new Date()
  const nowMs = now.getTime()

  const refresh = shouldRefresh({
    lastRefreshAt: q.lastRefreshAt ?? null,
    nowMs,
    backgrounded: q.backgrounded === '1',
  })

  const queue = dueQueue({ limit: COUNT_LIMIT, now, scope: writeScope(principal) })
  const dueTimes = queue.map((card) => Date.parse(card.due)).filter((t) => Number.isFinite(t))
  const dueNow = dueTimes.filter((t) => t <= nowMs).length
  const upcoming = dueTimes.filter((t) => t > nowMs)
  const snapshot: WidgetSnapshot = {
    dueCount: dueNow,
    nextDueAt: upcoming.length > 0 ? Math.min(...upcoming) : null,
    updatedAt: nowMs,
    theme: themeFor(q.theme),
  }
  // The lock surface never gets more than the safe copy, even though today's snapshot has no deck
  // name: a field added to the snapshot later stays off the lock screen without anyone remembering.
  const stored = q.surface === 'lock' ? lockScreenSafe(snapshot) : snapshot
  return Response.json({
    ok: true,
    surface: q.surface,
    refresh,
    refreshIntervalMs: REFRESH_INTERVAL_MS,
    staleAfterMs: STALE_AFTER_MS,
    snapshot: stored,
    view: renderWidget(snapshot, q.surface, nowMs),
    tapTarget: tapTarget(),
  })
})
