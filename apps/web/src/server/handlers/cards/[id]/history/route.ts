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
import { listCardReviews } from '@learning-hub/db/repos/card-history'
import { cards } from '@learning-hub/db/schema/01-content'
import { eq } from 'drizzle-orm'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const idSchema = z.coerce.number().int().positive()

/** A query number, or undefined when absent or not a number: the core builder clamps both. */
const queryNumber = (raw: string | null): number | undefined => {
  if (raw === null || raw.trim() === '') return undefined
  const value = Number(raw)
  return Number.isFinite(value) ? value : undefined
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const parsed = idSchema.safeParse(url.pathname.split('/').filter(Boolean).slice(-2)[0])
  if (!parsed.success) throw new ApiError(400, 'bad card id')
  const cardId = parsed.data

  const [card] = db.select({ id: cards.id }).from(cards).where(eq(cards.id, cardId)).limit(1).all()
  if (!card) throw new ApiError(404, 'card not found')

  const page = listCardReviews(cardId, {
    limit: queryNumber(url.searchParams.get('limit')),
    offset: queryNumber(url.searchParams.get('offset')),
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
