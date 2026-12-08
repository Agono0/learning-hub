/**
 * /api/decks/:id/daily-goal — the deck's own daily review target (spec 10.110 DGT-001, DGT-002).
 *
 * GET answers the goal, today's count against it, the progress the copy is built from, and the
 * suggestion the goal field offers. PUT sets or clears the goal. A goal is one column on the deck:
 * no card row changes, and nothing here feeds streaks or the queue's limits.
 *
 * Access: requirePrincipal is the first call in both verbs.
 */
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { dailyGoalProgress, suggestDailyGoal } from '@learning-hub/core/decks/daily-goal'
import { localDayBoundsIso } from '@learning-hub/core/notification-center/index'
import { db } from '@learning-hub/db/client'
import {
  deckDailyReviewCounts,
  deckReviewsInWindow,
  readDeckDailyGoal,
  setDeckDailyGoal,
} from '@learning-hub/db/repos/deck-daily-goal'
import { decks } from '@learning-hub/db/schema/01-content'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.create', 'content.read'],
} as const

const goalSchema = z.object({ goal: z.number().int().min(0).max(2000).nullable() }).strict()

const GOAL_HISTORY_DAYS = 28

function deckCap(deckId: number, workspaceId: string | null): number | null {
  requireDeckInWorkspace(deckId, workspaceId)
  const [row] = db
    .select({ cap: decks.maxReviewsPerDay })
    .from(decks)
    .where(eq(decks.id, deckId))
    .limit(1)
    .all()
  return row?.cap ?? null
}

function deckExists(deckId: number, workspaceId: string | null): boolean {
  const [row] = db.select({ id: decks.id }).from(decks).where(eq(decks.id, deckId)).limit(1).all()
  if (!row) return false
  requireDeckInWorkspace(deckId, workspaceId)
  return true
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const deckId = Number(url.pathname.split('/').filter(Boolean).slice(-2)[0])
  if (!Number.isInteger(deckId) || deckId <= 0) throw new ApiError(400, 'bad deck id')
  if (!deckExists(deckId, principal.workspaceId)) throw new ApiError(404, 'deck not found')

  const offsetMinutes = Number(url.searchParams.get('offsetMinutes') ?? '0')
  const { dayStartIso, dayEndIso, dayKey } = localDayBoundsIso(
    Number.isFinite(offsetMinutes) ? offsetMinutes : 0,
  )
  const goal = readDeckDailyGoal(deckId)
  const done = deckReviewsInWindow(deckId, { dayStartIso, dayEndIso })
  const sinceIso = new Date(
    Date.parse(dayEndIso) - GOAL_HISTORY_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString()
  const history = deckDailyReviewCounts(deckId, sinceIso, { untilIso: dayEndIso })

  return Response.json({
    ok: true,
    dayKey,
    goal,
    done,
    progress: dailyGoalProgress({ goal, done, cap: deckCap(deckId, principal.workspaceId) }),
    suggestion: suggestDailyGoal(history),
  })
})

export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const url = new URL(req.url)
  const deckId = Number(url.pathname.split('/').filter(Boolean).slice(-2)[0])
  if (!Number.isInteger(deckId) || deckId <= 0) throw new ApiError(400, 'bad deck id')
  if (!deckExists(deckId, principal.workspaceId)) throw new ApiError(404, 'deck not found')

  const body = await readJson(req, goalSchema)
  const saved = setDeckDailyGoal(deckId, body.goal)
  const done = deckReviewsInWindow(deckId, localDayBoundsIso(0))
  return Response.json({
    ok: true,
    goal: saved.goal,
    progress: dailyGoalProgress({
      goal: saved.goal,
      done,
      cap: deckCap(deckId, principal.workspaceId),
    }),
  })
})
