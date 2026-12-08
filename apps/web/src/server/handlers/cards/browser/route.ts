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
import { and, eq } from 'drizzle-orm'
import { cardPreviewText } from '@learning-hub/core/cards'
import {
  describeFilter,
  filterKey,
  pageCandidates,
  parseBrowserFilter,
} from '@learning-hub/core/browser/index'
import { db } from '@learning-hub/db/client'
import { readBrowserCandidates } from '@learning-hub/db/repos/card-browser'
import { decks } from '@learning-hub/db/schema/01-content'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sameDeckWorkspace } from '@/server/deck-scope'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  // A filter names a deck, a tag or a state, and none of those is a workspace: the caller's own is
  // the scope, so a card in another workspace is not a row this read can see (#6433).
  const scope = writeScope(principal)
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

  const { rows, truncated } = readBrowserCandidates(parsed.filter, scope)
  const candidates = rows.map((row) => ({
    id: row.id,
    text: cardPreviewText(row.type, row.content) ?? '',
    due: row.due,
    createdAt: row.createdAt,
  }))
  const paged = pageCandidates(candidates, parsed.filter, { truncated })
  const byId = new Map(rows.map((row) => [row.id, row]))

  // The sentence above the list names the deck it is filtering on. The filter carries an id, and an
  // id is not a name: printed bare it read "deck 1" two inches under a filter field saying
  // "Biology". One row read by primary key, and only when a deck is actually filtered on - and only
  // when that deck is the caller's, because a deck id in the filter is an id from the request too
  // (#6433). A deck in another workspace names nothing rather than naming itself.
  const [deckRow] =
    parsed.filter.deckId === null
      ? []
      : await db
          .select({ name: decks.name })
          .from(decks)
          .where(and(eq(decks.id, parsed.filter.deckId), sameDeckWorkspace(scope.workspaceId)))
          .limit(1)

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
    described: describeFilter(parsed.filter, deckRow?.name ?? null),
  })
})
