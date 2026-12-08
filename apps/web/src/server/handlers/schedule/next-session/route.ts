/**
 * GET /api/schedule/next-session — the next sitting `/schedule` should show.
 *
 * The schedule page has a 30-day task timeline and a due count, and neither answers the question a
 * learner actually has before they start: how much of this do I do in one go? This route answers it
 * from the learner's own review history instead of a fixed number:
 *
 *   recentFatigueReviews -> runFatigueAudit -> planNextSession(dueQueue ids)
 *
 * `runFatigueAudit` finds where accuracy starts to fall inside a session (the knee), measured on
 * held-out reviews so it is not just the worst-looking cut-off in the data; `planNextSession` cuts
 * the due queue at that point and says how long the first sitting should take at the learner's own
 * pace. When there is not enough history to say anything, the queue comes back whole and the
 * headline says so — the route never invents a limit.
 *
 * Everything is computed for the caller: `requirePrincipal` first, then the queue and the reviews
 * the signed-in owner can see. Nothing here is cached across users.
 */
import {
  planNextSession,
  runFatigueAudit,
  summarizeFatigue,
} from '@learning-hub/core/session-fatigue'
import { recentFatigueReviews } from '@learning-hub/db/repos/cards'
import { dueQueue } from '@learning-hub/db/repos/fsrs'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

/** Most reviews the audit reads; the audit's own defaults drop anything outside its 60-day window. */
const REVIEW_LIMIT = 5000
/** Most due cards considered for one sitting. The queue itself is capped well below this. */
const QUEUE_LIMIT = 200

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const reviews = recentFatigueReviews({ limit: REVIEW_LIMIT, scope: writeScope(principal) })
  const audit = runFatigueAudit(reviews)
  const queue = dueQueue({ limit: QUEUE_LIMIT, scope: writeScope(principal) })
  const next = planNextSession(
    queue.map((card) => card.id),
    audit,
  )
  const report = summarizeFatigue(audit)
  return Response.json({
    next,
    report,
    dueCount: queue.length,
    knee: audit.knee,
    curve: audit.curve,
    usableSessions: audit.usableSessions,
    reviews: audit.reviews,
    windowDays: audit.windowDays,
  })
})

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

