/**
 * /api/audio/tmr/cues — Targeted Memory Reactivation (TMR) sleep consolidation cues.
 *
 * GET  → cues queued for tonight's replay.
 * POST → `mint_cue` (one card), `mint_recent` (every card reviewed in the last
 *        `sinceHours`, default 24 — TMR only helps same-day learning, Rasch & Born
 *        2007), `record_sleep_playback` (cards replayed during sleep), or
 *        `record_sleep_session` (one finished night: cues played and minutes, written to
 *        `circadian_audio_sessions` as mode `sleep_tmr`; spec 46.03 MTC-306). The session action
 *        calls requirePrincipal first; the older actions are unchanged.
 */
import { z } from 'zod'
import { generateTmrEarcon } from '@learning-hub/core'
import {
  cardExists,
  getTmrCuesForSleepReplay,
  mintTmrCuesForRecentReviews,
  recordCircadianAudioSession,
  recordSleepTmrPlayback,
  upsertTmrCue,
} from '@learning-hub/db'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/** A night is at most 16 hours; anything longer is a forgotten open screen, not sleep. */
const MAX_NIGHT_SECONDS = 16 * 3600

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
  z.object({
    action: z.literal('record_sleep_session'),
    cuesPlayed: z.number().int().min(0).max(5000),
    durationSeconds: z.number().int().min(0).max(MAX_NIGHT_SECONDS),
  }),
])

const tmrQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(35),
})

export const GET = withRoute(async (req: Request) => {
  const { limit } = readQuery(req, tmrQuerySchema)
  return Response.json({ ok: true, cues: getTmrCuesForSleepReplay(limit) })
})

export const POST = withRoute(async (req: Request) => {
  // A night record belongs to the owner's session: check it before the body is parsed or anything is written.
  const peek = (await req
    .clone()
    .json()
    .catch(() => null)) as { action?: unknown } | null
  if (peek?.action === 'record_sleep_session') requirePrincipal(req)
  const body = await readJson(req, tmrPostSchema)

  switch (body.action) {
    case 'mint_cue': {
      if (!cardExists(body.cardId)) throw new ApiError(404, 'card not found')
      const cue = upsertTmrCue(body.cardId, generateTmrEarcon(body.cardId))
      return Response.json({ ok: true, cue })
    }
    case 'mint_recent': {
      const since = new Date(Date.now() - body.sinceHours * 3_600_000).toISOString()
      const minted = mintTmrCuesForRecentReviews(since, body.limit)
      return Response.json({ ok: true, minted })
    }
    case 'record_sleep_playback': {
      recordSleepTmrPlayback(body.playedCardIds)
      return Response.json({ ok: true, playedCount: body.playedCardIds.length })
    }
    case 'record_sleep_session': {
      const session = recordCircadianAudioSession({
        sessionMode: 'sleep_tmr',
        cardsReviewed: body.cuesPlayed,
        durationSeconds: body.durationSeconds,
      })
      return Response.json({ ok: true, sessionId: session.id }, { status: 201 })
    }
  }
})
