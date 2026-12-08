/**
 * /api/arena/nemesis — the cards the arena keeps catching you on.
 *
 * GET → per-card performance derived from the accepted grade logs of settled
 * runs (see core analyzeCardPerformance): top nemeses, redeemed cards (hurt
 * before, live streak now) and a mastery-tier breakdown. Card fronts are
 * resolved best-effort; deleted cards render as a placeholder.
 *
 * Practice insight only. Grades are client-controlled and honor-system, so
 * this never feeds the SRS scheduler and never moves the economy.
 */
import { queryLimit } from '@/lib/query-params'
import { and, inArray } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { listSettledGradeLogs } from '@learning-hub/db/repos/arena'
import { inCurriculumWorkspace } from '@learning-hub/db/repos/curriculum-scope'
import { cards } from '@learning-hub/db/schema/01-content'
import { ARENA_GRADE_LOG_WINDOW } from '@learning-hub/core/arena/card-timeline'
import { cardFormatLabel, cardFrontText } from '@learning-hub/core/cards-text'
import {
  analyzeCardPerformance,
  rankNemeses,
  redeemedCards,
  tierBreakdown,
  type CardArenaStats,
} from '@learning-hub/core/arena/nemesis'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const FRONT_MAX = 140

function frontOf(content: unknown, type: string): string {
  // A card whose front is a picture still says what it is (#7694).
  const text = cardFrontText(content) ?? cardFormatLabel(type)
  return text.length > FRONT_MAX ? `${text.slice(0, FRONT_MAX - 1)}…` : text
}

/**
 * The image an occlusion card draws its front from, and null for every other format (#7690).
 *
 * `cardFrontText` answers null for these on purpose - the front is a picture and region rects, not
 * text - so the row can only draw the card if it carries the id the picture lives under. This is
 * the id the review screen already reads at `apps/web/app/review/page.tsx:2962`.
 */
function occlusionImageId(content: unknown): number | null {
  const image = (content as { occlusion?: { imageId?: unknown } } | null)?.occlusion?.imageId
  return typeof image === 'number' && Number.isInteger(image) && image > 0 ? image : null
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const scope = writeScope(principal)
  const url = new URL(req.url)
  const limit = queryLimit(url.searchParams, 5, 20)

  // The grade logs are the caller's own runs, keyed the way the write path keys them (#7720).
  // `arena_sessions` has no workspace column; `user_id` is the ownership it has.
  const logs = listSettledGradeLogs({ userId: worldUserId(principal), limit: ARENA_GRADE_LOG_WINDOW })
  const all = analyzeCardPerformance(logs)
  const nemeses = rankNemeses(all, limit)
  const redeemed = redeemedCards(all, limit)

  const ids = [...new Set([...nemeses, ...redeemed].map((s) => s.cardId))]
  const rows = ids.length
    ? await db
        .select({ id: cards.id, content: cards.content, type: cards.type })
        .from(cards)
        .where(and(inArray(cards.id, ids), inCurriculumWorkspace(cards.workspaceId, scope.workspaceId)))
    : []
  const byId = new Map(rows.map((r) => [r.id, r]))
  const decorate = (s: CardArenaStats) => ({
    ...s,
    front: byId.has(s.cardId)
      ? frontOf(byId.get(s.cardId)!.content, byId.get(s.cardId)!.type)
      : '(card removed)',
    format: byId.get(s.cardId)?.type ?? null,
    imageId: occlusionImageId(byId.get(s.cardId)?.content),
  })

  return Response.json({
    sampledRuns: logs.length,
    cardsSeen: all.length,
    tiers: tierBreakdown(all),
    nemeses: nemeses.map(decorate),
    redeemed: redeemed.map(decorate),
  })
})
