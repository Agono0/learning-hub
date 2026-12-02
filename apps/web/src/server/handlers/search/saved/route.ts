/**
 * /api/search/saved — saved shared searches (spec 09 COL-125).
 *
 * GET    ?workspaceId=…                 -> { ok, searches: [{ name, query, scope, scopeLabelKey, link }] }
 * POST   { workspaceId, name, query, scope } -> 201 { ok, search }
 * DELETE ?workspaceId=…&name=…          -> { ok }
 *
 * A saved search is a query and a scope, never results (rule 1), personal to the learner (rule 6),
 * and shared only as a link to the query (rule 7). Names, length caps and the 100-entry ceiling come
 * from the existing saved-searches repo, so there is one rule source. This route adds the scope.
 *
 * Known gap: deleting goes through the existing sync tombstone, so a deleted search keeps its name
 * and query in a row marked deleted until sync has carried it. COL-125 rule 9 says "no row"; that
 * conflicts with the L6 sync design and is for the owner of that table to rule on.
 */
import { z } from 'zod'
import { listPageWorkspaces, savedSearchesRepo, savedSearchScopeRepo } from '@learning-hub/db'
import { isSearchScope, reopenSavedSearch } from '@learning-hub/core/search/saved-scope'
import { savedSearchQuota } from '@learning-hub/core/search/saved-run'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const postSchema = z.object({
  workspaceId: z.string().min(1).max(200),
  name: z.string().max(200),
  query: z.string().max(400),
  scope: z.string().max(20).optional(),
})

function scopedWorkspace(req: Request, workspaceId: string) {
  requirePrincipal(req, { workspaceId })
  const workspace = listPageWorkspaces().find(
    (row) => row.id === workspaceId && row.deletedAt === null,
  )
  if (!workspace) throw new ApiError(404, 'Workspace not found')
}

function view(row: { name: string; query: string; scope: string }) {
  const r = reopenSavedSearch(row)
  return {
    name: row.name,
    query: r.query,
    scope: r.scope,
    scopeLabelKey: r.scopeLabelKey,
    link: r.link,
  }
}

export const GET = withRoute(async (req: Request) => {
  const workspaceId = (new URL(req.url).searchParams.get('workspaceId') ?? '').trim()
  if (!workspaceId) throw new ApiError(400, 'A workspace is required')
  scopedWorkspace(req, workspaceId)
  return Response.json({
    ok: true,
    searches: savedSearchScopeRepo.listScopedSavedSearches().map(view),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, postSchema)
  scopedWorkspace(req, body.workspaceId)
  const scope = body.scope ?? 'all'
  if (!isSearchScope(scope)) throw new ApiError(400, 'Unknown scope')
  // COL-435 rule 5: 50 per member per workspace. The list is the member's own (a saved search is
  // personal), so the live rows are the count. Refused before the name is validated: a person at
  // the ceiling needs to delete something, and telling them a duplicate name would be misleading.
  const quota = savedSearchQuota(savedSearchScopeRepo.listScopedSavedSearches().length)
  if (!quota.allowed)
    throw new ApiError(409, 'Too many saved searches', {
      messageId: quota.messageKey,
      limit: quota.limit,
    })
  const result = savedSearchesRepo.addSavedSearch({ name: body.name, query: body.query })
  if (!result.ok)
    return Response.json({ ok: false, error: result.error, code: result.error }, { status: 400 })
  savedSearchScopeRepo.setSavedSearchScope(result.search.name, scope)
  return Response.json({ ok: true, search: view({ ...result.search, scope }) }, { status: 201 })
})

export const DELETE = withRoute(async (req: Request) => {
  const url = new URL(req.url)
  const workspaceId = (url.searchParams.get('workspaceId') ?? '').trim()
  const name = (url.searchParams.get('name') ?? '').trim()
  if (!workspaceId || !name) throw new ApiError(400, 'A workspace and a name are required')
  scopedWorkspace(req, workspaceId)
  if (!savedSearchesRepo.removeSavedSearch(name)) throw new ApiError(404, 'No such saved search')
  return Response.json({ ok: true })
})
