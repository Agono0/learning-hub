/**
 * /api/vacation — one switch that pauses every deck until a stated day (spec 10.48 VAC-001).
 *
 * POST takes the switch (or moves a running one's return day) and answers with what it covered, how
 * many decks it left alone because their own pause runs longer, and the day everything comes back.
 * DELETE ends it early, resuming exactly the pauses it set. Neither touches a card row: both go
 * through the ordinary per-deck pause, which is a filter.
 *
 * Access: requirePrincipal is the first call on both methods.
 */
import { z } from 'zod'
import { parsePauseDate } from '@learning-hub/core/decks/pause'
import {
  currentVacation,
  endVacation,
  startVacation,
  vacationCoverage,
} from '@learning-hub/db/repos/vacations'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const startSchema = z
  .object({
    /** The day every covered deck comes back, `YYYY-MM-DD` in the caller's own calendar. */
    returnDate: z.string().max(10),
    /** The caller's today, so the check uses the owner's day boundary rather than the server's. */
    today: z.string().max(10).optional(),
  })
  .strict()

function todayFrom(req: Request, given?: string): string {
  return (
    parsePauseDate(given) ??
    parsePauseDate(new URL(req.url).searchParams.get('today')) ??
    new Date().toISOString().slice(0, 10)
  )
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ ok: true, vacation: currentVacation(), size: vacationCoverage(undefined, writeScope(principal)) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, startSchema)
  const res = startVacation({ returnDate: body.returnDate, today: todayFrom(req, body.today) })
  if (!res.ok) throw new ApiError(422, res.refusal, undefined, res.refusal)
  return Response.json({
    ok: true,
    vacation: res.vacation,
    returnDate: res.plan.returnDate,
    paused: res.plan.pauses,
    kept: res.plan.kept,
  })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const ended = endVacation()
  if (!ended) throw new ApiError(404, 'No vacation is running', undefined, 'no_vacation')
  return Response.json({ ok: true, vacation: ended.vacation, resumed: ended.resumed })
})
