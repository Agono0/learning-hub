/**
 * /api/search/shared — shared search over the index (spec 09 COL-120).
 *
 * GET ?workspaceId=…&q=…&scope=shared|mine|all&trash=1&limit=…
 *   -> 200 { ok, scope, results: [{ pageId, blockId, kind, text, updatedAt, trashLabelKey? }], count }
 *   -> 400 no query, an unknown scope, or no workspace
 *   -> 403 a session pinned to another workspace, or someone who is not a member
 *   -> 404 the workspace is not there
 *
 * The scope and the trash toggle are the two things COL-120 adds to a search: `shared` is content
 * shared with the workspace, `mine` is the learner's own, `all` is both; deleted content is left out
 * unless the toggle asks for it, and rows that come back with it are labelled as trash rather than
 * looking like live content. Both rules live in `@learning-hub/core/search/scope` and are applied
 * here against the index rows, so the route only gathers the evidence.
 */
import { listPageWorkspaces, searchIndex } from '@learning-hub/db'
import { TRASH_LABEL_KEY, parseScope } from '@learning-hub/core/search/scope'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const MAX_QUERY = 400
const MAX_LIMIT = 200

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const url = new URL(req.url)
  const workspaceId = (url.searchParams.get('workspaceId') ?? '').trim()
  if (!workspaceId) throw new ApiError(400, 'A workspace is required')
  const workspace = listPageWorkspaces().find(
    (row) => row.id === workspaceId && row.deletedAt === null,
  )
  if (!workspace) throw new ApiError(404, 'Workspace not found')

  const query = (url.searchParams.get('q') ?? '').trim()
  if (!query) throw new ApiError(400, 'A query is required')
  if (query.length > MAX_QUERY) throw new ApiError(400, 'The search is too long')

  const scope = parseScope(url.searchParams.get('scope'))
  if (scope === null) throw new ApiError(400, 'Unknown scope')

  const includeTrash = url.searchParams.get('trash') === '1'
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(url.searchParams.get('limit') ?? 50) || 50))

  const rows = searchIndex({ workspaceId, query, scope, includeTrash, limit })
  const results = rows.map((row) => ({
    ...row,
    ...(includeTrash ? { trashLabelKey: TRASH_LABEL_KEY } : {}),
  }))
  return Response.json({ ok: true, scope, results, count: results.length })
})
