/**
 * /api/decks/:id/pause — pause a deck until a day, change that day, or end the pause early.
 *
 * A pause is a filter (spec 10.35 CFD-001): the deck leaves the due queue and the forecasts for the
 * span, no card row is touched, and the deck comes back by itself on the day it named. POST needs the
 * day it comes back (an open-ended break is suspending the cards); DELETE ends the pause now and the
 * same return applies.
 *
 * Access: requirePrincipal is the first call on both methods.
 */
import { z } from 'zod'
import { isPausedOn, parsePauseDate, planPause, planUnpause } from '@learning-hub/core/decks/pause'
import { pauseDeck, unpauseDeck } from '@learning-hub/db/repos/deck-pause'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.create',
} as const

const pauseSchema = z
  .object({
    /** The day the deck comes back, `YYYY-MM-DD` in the caller's own calendar. */
    until: z.string().max(10),
    /** The caller's today, so the check uses the owner's day boundary rather than the server's. */
    today: z.string().max(10).optional(),
  })
  .strict()

type Context = { params: Promise<{ id: string }> }

function deckIdOf(id: string): number {
  const deckId = Number(id)
  if (!Number.isInteger(deckId) || deckId <= 0) {
    throw new ApiError(400, 'A deck id is required', undefined, 'deck_id_required')
  }
  return deckId
}

/** The caller's day when it sends one, else the query string, else the server's own UTC day. */
function todayFrom(req: Request, given?: string): string {
  return (
    parsePauseDate(given) ??
    parsePauseDate(new URL(req.url).searchParams.get('today')) ??
    new Date().toISOString().slice(0, 10)
  )
}

export const POST = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const deckId = deckIdOf((await ctx.params).id)
  // The id in the path names a deck, and the capability proves only that the caller holds it
  // somewhere: without this a caller in one workspace pauses another's deck (#6433).
  requireDeckInWorkspace(deckId, principal.workspaceId)
  const body = await readJson(req, pauseSchema)
  const today = todayFrom(req, body.today)
  const plan = planPause({ pausedUntil: body.until, today })
  if (!plan.ok) throw new ApiError(422, plan.refusal, undefined, plan.refusal)
  const deck = pauseDeck(deckId, plan.pausedUntil)
  if (!deck) throw new ApiError(404, 'No such deck', undefined, 'deck_not_found')
  return Response.json({
    ok: true,
    deck,
    pausedUntil: plan.pausedUntil,
    days: plan.days,
    paused: isPausedOn(plan.pausedUntil, today),
  })
})

export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const deckId = deckIdOf((await ctx.params).id)
  requireDeckInWorkspace(deckId, principal.workspaceId)
  const ended = unpauseDeck(deckId)
  if (!ended) throw new ApiError(404, 'No such deck', undefined, 'deck_not_found')
  const plan = planUnpause({ pausedUntil: ended.hadUntil, today: todayFrom(req) })
  return Response.json({
    ok: true,
    deck: ended.deck,
    backOn: plan.backOn,
    wasPaused: plan.wasPaused,
  })
})
