/**
 * /api/cards/:id/history — the card's last reviews (spec 10.14 STC-003).
 *
 * Read-only: it lists what `revlog` recorded, newest first, with undone reviews kept and marked
 * rather than dropped, and with the page size stated so a long history is paginated instead of
 * truncated. The rows are built by `buildHistory` in core, which is also what the tests drive.
 *
 * The database applies the page, so the builder is called with the rows already offset and an
 * offset of zero: passing the offset twice would skip a page on every "load more".
 *
 * Access: requirePrincipal is the first call.
 */
import { z } from 'zod'
import { buildHistory, historyHasMore, summarizeHistory } from '@learning-hub/core/stats/history'
import { db } from '@learning-hub/db/client'
import { installHoldsOneSeat } from '@learning-hub/db/repos/card-learner-state'
import { listCardReviews } from '@learning-hub/db/repos/card-history'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireCardReachable } from '@/server/deck-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const idSchema = z.coerce.number().int().positive()

/** A query number, or undefined when absent or not a number: the core builder clamps both. */
const queryNumber = (raw: string | null): number | undefined => {
  if (raw === null || raw.trim() === '') return undefined
  const value = Number(raw)
  return Number.isFinite(value) ? value : undefined
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const parsed = idSchema.safeParse(url.pathname.split('/').filter(Boolean).slice(-2)[0])
  if (!parsed.success) throw new ApiError(400, 'bad card id')
  const cardId = parsed.data

  // The id comes from the address, so the capability says nothing about this row (#7089, #6433): a
  // card in another workspace answers the same 404 as a missing one, and its reviews are never read.
  requireCardReachable(principal, cardId)

  // Whose history (#6794). On an install with one seat every review of the card is that person's,
  // and the rows written before a review carried an actor are theirs too, so the list stays whole.
  // On an install with more, another seat's grades of the card are not this reader's study history.
  const page = listCardReviews(cardId, {
    limit: queryNumber(url.searchParams.get('limit')),
    offset: queryNumber(url.searchParams.get('offset')),
    actorId: installHoldsOneSeat(db) ? undefined : principal.actorId,
  })
  const rows = buildHistory(page.rows, new Set(page.undoneIds), { limit: page.limit, offset: 0 })

  return Response.json({
    ok: true,
    limit: page.limit,
    offset: page.offset,
    total: page.total,
    hasMore: historyHasMore(page.total, page.offset, page.limit),
    rows,
    summary: summarizeHistory(rows),
  })
})
