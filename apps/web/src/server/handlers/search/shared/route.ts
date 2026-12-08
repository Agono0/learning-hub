/**
 * /api/search/shared — shared search over the index (spec 09 COL-120).
 *
 * GET ?workspaceId=…&q=…&scope=shared|mine|all&trash=1&limit=…&kind=page,comment,attachment&site=<siteId>
 *   -> 200 { ok, scope, results: [{ pageId, blockId, kind, text, updatedAt, trashLabelKey? }], count }
 *   -> 400 no query, an unknown scope, or no workspace
 *   -> 403 a session pinned to another workspace, or someone who is not a member
 *   -> 404 the workspace is not there
 *
 * `kind` narrows the rows to page text, comments, or the text of an attached file, and `site`
 * narrows them to the pages published on one site, so a learner can ask a question of one site
 * instead of the whole workspace. An unknown kind or site is refused rather than ignored.
 *
 * The scope and the trash toggle are the two things COL-120 adds to a search: `shared` is content
 * shared with the workspace, `mine` is the learner's own, `all` is both; deleted content is left out
 * unless the toggle asks for it, and rows that come back with it are labelled as trash rather than
 * looking like live content. Both rules live in `@learning-hub/core/search/scope` and are applied
 * here against the index rows, so the route only gathers the evidence.
 */
import { searchIndex } from '@learning-hub/db/repos/search-index'
import { listPageWorkspaces } from '@learning-hub/db/repos/workspaces'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { TRASH_LABEL_KEY, parseScope } from '@learning-hub/core/search/scope'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const MAX_QUERY = 400
const MAX_LIMIT = 200

/** The row kinds a search can narrow to. The index writes exactly these three. */
const INDEX_KINDS = ['page', 'comment', 'attachment'] as const
type IndexKindFilter = (typeof INDEX_KINDS)[number]

function parseKinds(params: URLSearchParams): readonly IndexKindFilter[] | undefined {
  const asked = params
    .getAll('kind')
    .flatMap((value) => value.split(','))
    .map((value) => value.trim().toLowerCase())
    .filter((value) => value.length > 0)
  if (asked.length === 0) return undefined
  const unknown = asked.find((value) => !INDEX_KINDS.includes(value as IndexKindFilter))
  if (unknown !== undefined) throw new ApiError(400, `Unknown kind: ${unknown}`)
  // A page's own text is written as a `block` row; `page` is the name the reader asked for.
  return INDEX_KINDS.filter((kind) => asked.includes(kind))
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const workspaceId = (url.searchParams.get('workspaceId') ?? '').trim()
  if (!workspaceId) throw new ApiError(400, 'A workspace is required')
  const workspace = listPageWorkspaces().find(
    (row) => row.id === workspaceId && row.deletedAt === null,
  )
  if (!workspace) throw new ApiError(404, 'Workspace not found')
  // The answer covers the whole workspace's index, so the caller needs a seat in it.
  requireWorkspaceMember(principal, workspaceId)

  const query = (url.searchParams.get('q') ?? '').trim()
  if (!query) throw new ApiError(400, 'A query is required')
  if (query.length > MAX_QUERY) throw new ApiError(400, 'The search is too long')

  const scope = parseScope(url.searchParams.get('scope'))
  if (scope === null) throw new ApiError(400, 'Unknown scope')

  const includeTrash = url.searchParams.get('trash') === '1'
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(url.searchParams.get('limit') ?? 50) || 50))

  const kinds = parseKinds(url.searchParams)
  const siteParam = (url.searchParams.get('site') ?? '').trim()
  let siteId: string | undefined
  if (siteParam.length > 0) {
    const site = sitesRepo.getSite(siteParam)
    if (!site || site.workspaceId !== workspaceId) throw new ApiError(404, 'Site not found')
    siteId = site.id
  }

  const kindsForIndex = kinds?.map((kind) => (kind === 'page' ? 'block' : kind)) as
    readonly ('block' | 'comment' | 'attachment')[] | undefined
  // The counts are what matched before the limit, so a narrowed answer can say what it left out
  // instead of looking complete.
  const all = searchIndex({ workspaceId, query, scope, includeTrash, kinds: kindsForIndex, siteId })
  const rows = all.slice(0, limit)
  const results = rows.map((row) => ({
    ...row,
    ...(includeTrash ? { trashLabelKey: TRASH_LABEL_KEY } : {}),
  }))
  const counts = {
    page: all.filter((row) => row.kind === 'block').length,
    comment: all.filter((row) => row.kind === 'comment').length,
    attachment: all.filter((row) => row.kind === 'attachment').length,
    total: all.length,
  }
  return Response.json({
    ok: true,
    scope,
    kinds: kinds ?? null,
    siteId: siteId ?? null,
    results,
    count: results.length,
    counts,
    truncated: rows.length < all.length,
  })
})
