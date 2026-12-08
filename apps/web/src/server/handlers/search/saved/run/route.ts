/**
 * /api/search/saved/run — run one saved search, counted against the workspace's monthly cap
 * (spec 09 COL-435, USE-001).
 *
 * The cap is claimed here, at the moment a run is served, and nowhere else: a run the cap refuses
 * writes no row, so the counter cannot move on a refusal. A workspace whose plan does not cap runs
 * (the unlimited sentinel) is allowed through and writes nothing, because a count nobody reads is a
 * row that only costs.
 *
 * The run itself executes where every search executes; this route answers with the link the run
 * produces, the remainder, and - when the cap refused - the message key and the reset time.
 */
import { z } from 'zod'
import { listPageWorkspaces } from '@learning-hub/db/repos/workspaces'
import * as savedSearchScopeRepo from '@learning-hub/db/repos/saved-search-scope'
import { workspaceSavedSearchRunQuota } from '@learning-hub/db/repos/saved-search-quota'
import { recordSavedSearchRun } from '@learning-hub/db/repos/saved-search-runs'
import { reopenSavedSearch } from '@learning-hub/core/search/saved-scope'
import { decideSavedSearchRun } from '@learning-hub/core/search/saved-run'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const postSchema = z.object({
  workspaceId: z.string().min(1).max(200),
  name: z.string().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  // Refuse an anonymous caller for its identity before its parameters are judged.
  requirePrincipal(req, { capability: 'content.read' })
  const body = await readJson(req, postSchema)
  requirePrincipal(req, { workspaceId: body.workspaceId })
  const workspace = listPageWorkspaces().find(
    (row) => row.id === body.workspaceId && row.deletedAt === null,
  )
  if (!workspace) throw new ApiError(404, 'Workspace not found')
  const saved = savedSearchScopeRepo.listScopedSavedSearches().find((row) => row.name === body.name)
  if (!saved) throw new ApiError(404, 'No such saved search')

  const quota = workspaceSavedSearchRunQuota(body.workspaceId)
  const decision = decideSavedSearchRun({
    limit: quota.limit,
    unreadable: quota.unreadable,
    used: quota.used,
  })
  if (!decision.allowed) {
    return Response.json(
      {
        ok: false,
        code: decision.messageKey,
        remaining: decision.remaining,
        resetAt: quota.resetAt,
      },
      { status: 429 },
    )
  }

  const reopened = reopenSavedSearch(saved)
  if (decision.counts) {
    recordSavedSearchRun({
      workspaceId: body.workspaceId,
      actorId: requirePrincipal(req).actorId,
      name: saved.name,
    })
  }
  return Response.json({ ok: true, link: reopened.link, remaining: decision.remaining })
})
