import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { updateStreakInTx } from '@learning-hub/db/review-service'
import { ensureStreakRow } from '@learning-hub/db/repos/streaks'
import { xpEvents } from '@learning-hub/db/schema/06-motivation-events'
import { withTransaction } from '@learning-hub/db/transaction'
import { isFreshStartMoment } from '@learning-hub/core/motivation'
import { dayKey } from '@learning-hub/core/streaks'
import { computeLevel } from '@learning-hub/core/motivation'
import { tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { seatLearner } from '@/server/seat-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/**
 * The caller's own streak row (#8396). The install's own seat reads the install's row; a member
 * reads theirs, created at zero on the first visit, so a member's page never shows the owner's run.
 */
function getStreakRow(seat: string | null) {
  return ensureStreakRow(seat, db)
}

/** GET /api/streaks — streak state + XP/level summary + fresh-start banner info. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const row = getStreakRow(seatLearner(principal).learnerId)
  const [xpRow] = db
    .select({ total: sql<number>`coalesce(sum(${xpEvents.amount}), 0)` })
    .from(xpEvents)
    .all()
  const total = xpRow?.total ?? 0
  const level = computeLevel(total)
  return Response.json({
    streak: {
      current: row.current,
      best: row.best,
      lastActiveDate: row.lastActiveDate,
      freezes: row.freezes,
      weekendAmulet: row.weekendAmulet,
    },
    xp: {
      total,
      level: level.level,
      progress: level.progress,
      xpForNextLevel: level.xpForNextLevel,
    },
    freshStart: isFreshStartMoment(dayKey(new Date())),
    todayDone: row.lastActiveDate === dayKey(new Date()),
  })
})

/**
 * POST /api/streaks — record today's activity. The duplicated read-modify-write
 * of the streaks table is replaced by the shared updateStreakInTx helper inside
 * one transaction (read + write + row-creation are now atomic).
 */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  // The day this records is the caller's own (#5654): the server owns the clock, the query string
  // says where the caller is. Missing or malformed reads as UTC, the same as every other route.
  const tzOffset = tzOffsetFromQuery(req)
  const seat = seatLearner(principal).learnerId
  const next = withTransaction((tx) => {
    ensureStreakRow(seat, tx)
    return updateStreakInTx(tx, new Date(), tzOffset, new Date(), seat)
  })
  return Response.json({
    ok: true,
    streak: next,
    todayDone: next.lastActiveDate === dayKey(new Date(), tzOffset),
  })
})
