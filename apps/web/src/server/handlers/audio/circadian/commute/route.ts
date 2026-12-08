/**
 * /api/audio/circadian/commute — Hands-free audio spaced repetition for commutes/walking.
 *
 * GET  → due cards as spoken cues; each cue's silent recall pause scales with the
 *        card's own FSRS stability (calculateAudioRecallPauseMs).
 * POST → grades every hands-free input through the ONE grading path
 *        (executeReview — FSRS/XP/mastery are never touched by hand), records the
 *        session with the number of cards actually graded, and mints a TMR cue for
 *        each graded card so tonight's sleep replay covers today's commute.
 *
 * Access: `requirePrincipal` is the first call in both handlers, so a request with no credential is
 * 401 and no review is graded for it.
 */
import { z } from 'zod'
import {
  BINAURAL_PRESETS,
  calculateAudioRecallPauseMs,
  circadianAudioSessionPayloadSchema,
} from '@learning-hub/core/circadian'
import { getDueCardsForAudio } from '@learning-hub/db/repos/audio'
import {
  claimCircadianAudioSession,
  mintTmrCues,
  recordCircadianAudioSession,
  settleCircadianAudioSession,
} from '@learning-hub/db/repos/circadian'
import { executeReview } from '@learning-hub/db/review-service'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { requireCardInWorkspace, requireDeckInCallerScope } from '@/server/deck-scope'
import { seatActor } from '@/server/seat-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const commuteQuerySchema = z.object({
  deckId: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(15),
  binaural: z.enum(['gamma_40hz', 'alpha_10hz', 'delta_2hz', 'none']).default('gamma_40hz'),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const query = readQuery(req, commuteQuerySchema)
  // A deck named by the request is the caller's, or there are no cues (#2421).
  if (query.deckId !== undefined) requireDeckInCallerScope(query.deckId, principal)
  const cards = getDueCardsForAudio(query.limit, query.deckId, undefined, writeScope(principal))

  const cues = cards.map((c) => ({
    cardId: c.id,
    promptText: c.front,
    /** What TTS should say — cloze blanks read as "blank", not "underscore". */
    spokenPrompt: c.spokenFront,
    answerText: c.back,
    deckName: c.deckName,
    pauseMs: calculateAudioRecallPauseMs(c.stability),
  }))

  return Response.json({
    ok: true,
    cues,
    binauralPreset: BINAURAL_PRESETS[query.binaural],
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, circadianAudioSessionPayloadSchema)

  // The session is filed against a deck the request names, so the deck is checked before anything
  // is graded or claimed (#2421).
  if (body.deckId !== undefined) requireDeckInCallerScope(body.deckId, principal)

  // 0. A resend of a POST that already landed grades nothing. The id is claimed before any card is
  //    graded, so the answer to a lost response is the stored count, not a second review of every
  //    card. A request with no id is graded as before.
  let claimedId: number | null = null
  if (body.requestId) {
    const claim = claimCircadianAudioSession({
      requestId: body.requestId,
      sessionMode: body.sessionMode,
      deckId: body.deckId,
      durationSeconds: body.durationSeconds,
      binauralMode: body.binauralMode,
      handsFreeInputs: body.handsFreeInputs,
    })
    if (claim.duplicate) {
      return Response.json({
        ok: true,
        session: claim.row,
        gradedCount: claim.row.cardsReviewed,
        failed: [],
        tmrCuesMinted: 0,
        warnings: [],
        duplicate: true,
      })
    }
    claimedId = claim.row.id
  }

  // 1. Grade each hands-free input through the single grading path. One bad card
  //    (deleted mid-session, say) must not lose the rest of the commute.
  const graded: Array<{ cardId: number; grade: number }> = []
  const failed: Array<{ cardId: number; error: string }> = []
  for (const input of body.handsFreeInputs) {
    try {
      // A grade is a write against the card it names, so the card is the caller's before a review
      // row is recorded (#2421). It fails into the same per-card list a deleted card does, so one
      // refused id still does not lose the rest of the commute.
      requireCardInWorkspace(input.cardId, principal.workspaceId)
      await executeReview({
        cardId: input.cardId,
        grade: input.grade,
        // The seat whose commute this was, so the review row is attributable (#6794).
        actorId: seatActor(principal),
        // latency is the learner's real response time; clamp to sane review bounds
        timeMs: Math.min(600_000, Math.max(0, Math.round(input.latencyMs))),
        // `today` deliberately omitted: the client timestamp is an unvalidated
        // string and the server clock is the scheduling source of truth.
      })
      graded.push({ cardId: input.cardId, grade: input.grade })
    } catch (err) {
      failed.push({
        cardId: input.cardId,
        error: err instanceof Error ? err.message : 'review failed',
      })
    }
  }

  // The reviews above are already committed. Everything below is bookkeeping and
  // must NOT turn the response into an error: a 500 here would invite the client
  // to retry the whole payload and grade the same cards twice.
  const warnings: string[] = []

  // 2. Record the session after grading, with the honest graded count.
  let session: ReturnType<typeof recordCircadianAudioSession> | null = null
  try {
    session =
      claimedId !== null
        ? settleCircadianAudioSession(claimedId, graded.length)
        : recordCircadianAudioSession({
            sessionMode: body.sessionMode,
            deckId: body.deckId,
            cardsReviewed: graded.length,
            durationSeconds: body.durationSeconds,
            binauralMode: body.binauralMode,
            handsFreeInputs: body.handsFreeInputs,
          })
  } catch (err) {
    console.error('[commute] session log failed after grading:', err)
    warnings.push('session log not saved')
  }

  // 3. Pair today's commute cards with sleep cues (Targeted Memory Reactivation).
  let tmrCuesMinted = 0
  try {
    tmrCuesMinted = mintTmrCues(graded.map((g) => g.cardId))
  } catch (err) {
    console.error('[commute] TMR cue minting failed after grading:', err)
    warnings.push('sleep cues not queued')
  }

  return Response.json({
    ok: true,
    session,
    gradedCount: graded.length,
    failed,
    tmrCuesMinted,
    warnings,
  })
})
