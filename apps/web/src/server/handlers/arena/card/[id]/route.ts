/**
 * /api/arena/card/[id] — one card's arena history.
 *
 * GET → the card's attempt timeline across settled runs (grade, confidence,
 * time per attempt), speed trend and streaks, built by the same core
 * analysis as the nemesis ranking. A card never seen in the arena is a 404.
 * The front is resolved best-effort (deleted cards render a placeholder).
 * Practice insight over self-reported grades; read-only.
 */
import { eq } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { listSettledGradeLogs } from '@learning-hub/db/repos/arena'
import { cards } from '@learning-hub/db/schema/01-content'
import { ARENA_GRADE_LOG_WINDOW, buildCardTimeline } from '@learning-hub/core/arena/card-timeline'
import { cardFormatLabel, cardFrontText } from '@learning-hub/core/cards-text'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'
import { requireCardReachable } from '@/server/deck-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const FRONT_MAX = 200

function frontOf(content: unknown, type: string): string {
  // A card whose front is a picture still says what it is (#7694).
  const text = cardFrontText(content) ?? cardFormatLabel(type)
  return text.length > FRONT_MAX ? `${text.slice(0, FRONT_MAX - 1)}…` : text
}

/**
 * The image an occlusion card draws its front from, and null for every other format (#7690).
 *
 * The same field the nemesis list carries, for the same reason: `cardFrontText` answers null for
 * these cards because their front is a picture, so a caller that wants to draw the card needs the id
 * the picture lives under - the one the review screen reads at `apps/web/app/review/page.tsx:2962`.
 */
function occlusionImageId(content: unknown): number | null {
  const image = (content as { occlusion?: { imageId?: unknown } } | null)?.occlusion?.imageId
  return typeof image === 'number' && Number.isInteger(image) && image > 0 ? image : null
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const id = Number(new URL(req.url).pathname.split('/').pop())
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'invalid card id')

  // The id comes from the address, so the capability says nothing about this row (#7089, #6433): a
  // card in another workspace answers the same 404 as a missing one, and its front text and grades
  // are never read.
  requireCardReachable(principal, id)

  // The grades are the caller's own runs (#7720): the card check above says the card is reachable,
  // and this says whose history of it is read.
  const timeline = buildCardTimeline(
    listSettledGradeLogs({ userId: worldUserId(principal), limit: ARENA_GRADE_LOG_WINDOW }),
    id,
  )
  if (timeline.attempts.length === 0) throw new ApiError(404, 'card has no arena history')

  const row = (await db.select().from(cards).where(eq(cards.id, id)).limit(1))[0]
  return Response.json({
    ...timeline,
    front: row ? frontOf(row.content, row.type) : '(card removed)',
    format: row?.type ?? null,
    imageId: row ? occlusionImageId(row.content) : null,
  })
})
