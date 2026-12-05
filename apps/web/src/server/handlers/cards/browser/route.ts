/**
 * /api/cards/browser — the card browser's read (spec 10.17 CBR-002).
 *
 * One bounded read, then the filter and the page are computed from it in core, so the total the
 * screen shows and the rows it lists come from the same set: a page is always a subset of the
 * counted set (CBR-002 rule 9). `totalIsFloor` is the honest half of that promise - when the read hit
 * the row guard's ceiling the total is a floor, and a bulk confirmation built on it says so.
 *
 * Access: requirePrincipal is the first call, as in every other route.
 */
import { cardPreviewText } from '@learning-hub/core/cards'
import {
  describeFilter,
  filterKey,
  pageCandidates,
  parseBrowserFilter,
} from '@learning-hub/core/browser/index'
import { readBrowserCandidates } from '@learning-hub/db/repos/card-browser'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const url = new URL(req.url)
  const parsed = parseBrowserFilter(url.searchParams)
  if (!parsed.ok)
    throw new ApiError(
      400,
      parsed.reason === 'empty'
        ? 'name a deck, a tag, a state, a suspension or a search'
        : `invalid ${parsed.detail}`,
      { parameter: parsed.detail },
    )

  const { rows, truncated } = readBrowserCandidates(parsed.filter)
  const candidates = rows.map((row) => ({
    id: row.id,
    text: cardPreviewText(row.type, row.content) ?? '',
    due: row.due,
    createdAt: row.createdAt,
  }))
  const paged = pageCandidates(candidates, parsed.filter, { truncated })
  const byId = new Map(rows.map((row) => [row.id, row]))

  return Response.json({
    ok: true,
    cards: paged.page.map((candidate) => {
      const row = byId.get(candidate.id)!
      return {
        id: row.id,
        deckId: row.deckId,
        tags: row.tags,
        suspended: row.suspended,
        buryUntil: row.buryUntil,
        state: row.state,
        due: row.due,
        reps: row.reps,
        lapses: row.lapses,
        preview: candidate.text,
      }
    }),
    total: paged.total,
    totalIsFloor: truncated,
    pageSize: parsed.filter.pageSize,
    offset: parsed.filter.offset,
    warnings: parsed.warnings,
    query: filterKey(parsed.filter),
    described: describeFilter(parsed.filter),
  })
})
