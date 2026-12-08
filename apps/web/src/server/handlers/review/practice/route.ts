/**
 * /api/review/practice — one card, read-only, for the practice screen (spec 10.56, PRC-001/002).
 *
 * GET ?cardId=<id>
 *   -> { ok, card: { id, front, back }, run: { status, statusLine, chrome, intervals, countsTowardStats }, realHref }
 *
 * This route deliberately has no write side. Practice must leave the schedule and the review log
 * untouched (PRC-001 rule 1), so there is nothing here to POST: the screen grades the learner in local
 * state and throws the grade away, and the only way a grade reaches the database is `realHref`, the
 * ordinary review path (PRC-002 rule 4: offer the real action instead of pretending to be a shortcut).
 *
 * The pretend intervals come from the same `previewGrades` call the real grade buttons use, with the
 * same retention and weights resolution as `/api/review` (deck setting first, then the global one), so a
 * number shown here can never disagree with the number on the real buttons (PRC-002 rule 1).
 *
 * A suspended, buried or retired card is served exactly like an active one (PRC-001 rule 3); the status
 * travels in `run.statusLine` so the screen can name it once, and nothing here can change it.
 */
import { eq } from 'drizzle-orm'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import {
  deckFsrsConfigs,
  globalFsrsConfig,
  resolveFsrsConfig,
} from '@learning-hub/db/repos/fsrs-config'
import { cardAnswerText, cardFrontText } from '@learning-hub/core/linter'
import { previewGrades } from '@learning-hub/core/fsrs'
import { practiceRun } from '@learning-hub/core/cards/practice'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireCardReachable } from '@/server/deck-scope'
import { db } from '@/lib/db'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  // The card and its deck are content, so the read needs `content.read` (the decks read uses the
  // same capability). An API key is bounded by its scopes; a session is unchanged.
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const raw = new URL(req.url).searchParams.get('cardId')
  if (raw === null || !/^[1-9]\d{0,14}$/.test(raw)) {
    return Response.json({ ok: false, code: 'bad-card-id' }, { status: 400 })
  }
  const cardId = Number(raw)
  // The card id is in the query, so the capability says nothing about the row (#3130): a card in a
  // workspace the caller cannot reach answers the same 404 as a card that is not there.
  requireCardReachable(principal, cardId)
  const [row] = await db.select().from(cards).where(eq(cards.id, cardId)).limit(1)
  if (!row) return Response.json({ ok: false, code: 'unknown-card' }, { status: 404 })

  // Same resolution as /api/review, from the one place that owns it, so the pretend numbers and
  // the real ones cannot drift apart.
  const { desiredRetention: retention, fsrsWeights: weights } = resolveFsrsConfig(
    row.deckId,
    deckFsrsConfigs([row.deckId], { db }),
    globalFsrsConfig({ db }),
  )

  const now = new Date()
  const preview = await previewGrades(row, retention, { now, weights })
  const run = practiceRun({ card: row, preview, asOf: now })

  return Response.json({
    ok: true,
    card: { id: row.id, front: cardFrontText(row.content), back: cardAnswerText(row.content) },
    run: {
      cardId: run.cardId,
      status: run.status,
      statusLine: run.statusLine,
      chrome: run.chrome,
      intervals: run.intervals,
      countsTowardStats: run.countsTowardStats,
    },
    // The real action, so the screen can offer it rather than imply practice is a shortcut.
    realHref: `/review?cardIds=${row.id}`,
  })
})
