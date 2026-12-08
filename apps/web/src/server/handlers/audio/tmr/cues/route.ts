/**
 * /api/audio/tmr/cues — Targeted Memory Reactivation (TMR) sleep consolidation cues.
 *
 * GET  → cues queued for tonight's replay.
 * POST → `mint_cue` (one card), `mint_recent` (every card reviewed in the last
 *        `sinceHours`, default 24 — TMR only helps same-day learning, Rasch & Born
 *        2007), `record_sleep_playback` (cards replayed during sleep), or
 *        `record_sleep_session` (one `sleep_tmr` row for a finished night).
 *
 * Access: `requirePrincipal` is the first call in both handlers, so a request with no credential is
 * 401 and nothing is minted or written for it.
 */
import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { generateTmrEarcon } from '@learning-hub/core/circadian'
import { db } from '@learning-hub/db/client'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import {
  getTmrCuesForSleepReplay,
  mintTmrCuesForRecentReviews,
  recordSleepTmrPlayback,
  upsertTmrCue,
} from '@learning-hub/db/repos/circadian'
import { recordCircadianAudioSession } from '@learning-hub/db/repos/circadian'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireCardInWorkspace, sameDeckWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const tmrPostSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('mint_cue'), cardId: z.number().int().positive() }),
  z.object({
    action: z.literal('mint_recent'),
    sinceHours: z.number().min(1).max(72).default(24),
    limit: z.number().int().min(1).max(200).default(40),
  }),
  z.object({
    action: z.literal('record_sleep_playback'),
    playedCardIds: z.array(z.number().int().positive()).max(1000).default([]),
  }),
  z
    .object({
      action: z.literal('record_sleep_session'),
      playedCount: z.number().int().min(0).max(1000),
      durationSeconds: z.number().int().min(0).max(86_400),
    })
    .strict(),
])

const tmrQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(35),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { limit } = readQuery(req, tmrQuerySchema)
  return Response.json({ ok: true, cues: getTmrCuesForSleepReplay(limit) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, tmrPostSchema)

  switch (body.action) {
    case 'mint_cue': {
      // A cue is minted for a card the caller can reach (#2421).
      requireCardInWorkspace(body.cardId, principal.workspaceId)
      const cue = upsertTmrCue(body.cardId, generateTmrEarcon(body.cardId))
      return Response.json({ ok: true, cue })
    }
    case 'mint_recent': {
      const since = new Date(Date.now() - body.sinceHours * 3_600_000).toISOString()
      const minted = mintTmrCuesForRecentReviews(since, body.limit)
      return Response.json({ ok: true, minted })
    }
    case 'record_sleep_playback': {
      // A cue belongs to its card, and a card's workspace is its deck's, so the list from the body
      // is narrowed to the cards the caller can see before anything is recorded (#2421).
      const mine = body.playedCardIds.length
        ? await db
            .select({ id: cards.id })
            .from(cards)
            .innerJoin(decks, eq(decks.id, cards.deckId))
            .where(
              and(inArray(cards.id, body.playedCardIds), sameDeckWorkspace(principal.workspaceId)),
            )
        : []
      const ids = mine.map((row) => row.id)
      recordSleepTmrPlayback(ids)
      return Response.json({ ok: true, playedCount: ids.length })
    }
    case 'record_sleep_session': {
      // One row per finished night, so the night is on record even when no flush ran first.
      const session = recordCircadianAudioSession({
        sessionMode: 'sleep_tmr',
        cardsReviewed: body.playedCount,
        durationSeconds: body.durationSeconds,
      })
      return Response.json({ ok: true, session }, { status: 201 })
    }
  }
})
