import { searchStoredNotes } from '@learning-hub/db'
import { MAX_QUERY_LENGTH } from '@learning-hub/core/note-system/index'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../pages/route'

/**
 * /api/note-search?q=...  (workspace scoped)
 * One query line: words, "phrases", #tag (nested tags included), tag:x, title:x,
 * [property:value] and [rating>3] clauses, and a leading - to leave a term out.
 * Returns { hits: [{ id, title, snippet }], truncated }.
 */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  return (
  pageAction(() => {
    const scope = pageScope(req)
    const url = new URL(req.url)
    const q = url.searchParams.get('q') ?? ''
    if (q.length > MAX_QUERY_LENGTH * 2) throw new ApiError(400, 'The search is too long')
    const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit') ?? 100) || 100))
    return Response.json(searchStoredNotes(scope, q, { limit }))
  }),
  )
})
