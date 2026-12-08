/**
 * /api/nearby/history/search (spec 26 LSYN-030).
 *
 * The history was only ever readable newest-first, which answers "what happened lately" and nothing
 * else. This is the question a person actually asks of it: "did that note ever sync, and what
 * happened to the device I paired last month".
 *
 * GET ?q=<text>&scope=events|sessions|all&limit=&cursor=at:N
 *
 * An empty query is a client error: the plain list already answers "show me everything".
 */
import * as syncHistorySearchRepo from '@learning-hub/db/repos/sync-history-search'
import { ApiError, withRoute } from '@/lib/api'
import { requireOwnerPrincipal } from '../../access'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  requireOwnerPrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const query = url.searchParams.get('q') ?? ''
  if (query.trim().length === 0) throw new ApiError(422, 'a search needs a query')
  const scopeParam = url.searchParams.get('scope') ?? 'all'
  const scope =
    scopeParam === 'events' || scopeParam === 'sessions' || scopeParam === 'all' ? scopeParam : null
  if (scope === null) throw new ApiError(422, 'scope must be events, sessions or all')
  const rawLimit = url.searchParams.get('limit')
  const limit = rawLimit === null ? undefined : Number(rawLimit)
  if (limit !== undefined && (!Number.isFinite(limit) || limit < 1)) {
    throw new ApiError(422, 'limit must be a positive number')
  }
  try {
    const result = syncHistorySearchRepo.searchSyncHistory({
      query,
      scope,
      limit,
      cursor: url.searchParams.get('cursor'),
    })
    return Response.json({ ok: true, ...result })
  } catch (err) {
    throw new ApiError(422, err instanceof Error ? err.message : 'history search failed')
  }
})
