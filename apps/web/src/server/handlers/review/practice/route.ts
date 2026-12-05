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
import { cards, decks, userSettings } from '@learning-hub/db'
import { cardAnswerText, cardFrontText, previewGrades } from '@learning-hub/core'
import { practiceRun } from '@learning-hub/core/cards/practice'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { db } from '@/lib/db'

export const GET = withRoute(async (req: Request) => {
  // The card's front and back leave the building here, so the read asks for the capability a
  // card read needs (#3130, #2777). Without it an owner-issued key reached any card by id whatever
  // its scopes were: a scope only narrows a key's capabilities, and a route that names none is
  // reachable by all of them.
  requirePrincipal(req, { capability: 'content.read' })
  const raw = new URL(req.url).searchParams.get('cardId')
  if (raw === null || !/^[1-9]\d{0,14}$/.test(raw)) {
    return Response.json({ ok: false, code: 'bad-card-id' }, { status: 400 })
  }
  const cardId = Number(raw)
  const [row] = await db.select().from(cards).where(eq(cards.id, cardId)).limit(1)
  if (!row) return Response.json({ ok: false, code: 'unknown-card' }, { status: 404 })

  // Same resolution order as /api/review: the deck's own retention and weights win, the global
  // settings fill in behind them, so the pretend numbers match the real ones.
  const [deckCfg] = await db
    .select({
      desiredRetention: decks.desiredRetention,
      fsrsWeights: decks.fsrsWeights,
    })
    .from(decks)
    .where(eq(decks.id, row.deckId))
    .limit(1)
  const [globalCfg] = await db.select().from(userSettings).limit(1)
  const retention = deckCfg?.desiredRetention ?? globalCfg?.desiredRetention ?? 0.9
  const weights = deckCfg?.fsrsWeights ?? globalCfg?.fsrsWeights ?? null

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
