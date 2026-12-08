/**
 * /api/search/index — how fresh the search index is, and the local rebuild (spec 09 COL-122).
 *
 * GET  ?workspaceId=… -> { ok, freshness, state, progress }
 *      `freshness` is the "index updated 3 minutes ago" line, and it is null while the index keeps
 *      up: the spec only shows it when the newest indexed change is more than a minute behind the
 *      newest content change.
 * POST { workspaceId, offset?, limit? } -> { ok, progress, event }
 *      Re-indexes one chunk of the workspace's pages and reports where the rebuild stands; the
 *      caller repeats until `progress.percent` is 100. A rebuild is idempotent: the same content
 *      produces the same index, and it never blocks the app because each call is bounded.
 *
 * The index is per device and never synced (rule 9): it is derived data, rebuilt from the stored
 * blocks, and the version marker forces a rebuild instead of a partial migration (rule 10).
 */
import { z } from 'zod'
import {
  indexFreshness,
  readIndexState,
  rebuildIndexChunk,
  rebuildProgressOf,
  rebuildRequired,
} from '@learning-hub/db/repos/search-index'
import { listPageWorkspaces } from '@learning-hub/db/repos/workspaces'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const postSchema = z.object({
  workspaceId: z.string().min(1).max(200),
  offset: z.number().int().min(0).max(100_000).optional(),
  limit: z.number().int().min(1).max(500).optional(),
})

/** The workspace, read inside the principal's scope so another workspace answers 404. */
function scopedWorkspace(req: Request, workspaceId: string) {
  requirePrincipal(req, { workspaceId })
  const workspace = listPageWorkspaces().find(
    (row) => row.id === workspaceId && row.deletedAt === null,
  )
  if (!workspace) throw new ApiError(404, 'Workspace not found')
  return workspace
}

function stateOf() {
  const state = readIndexState()
  return {
    indexVersion: state.indexVersion,
    lastIndexedAtMs: state.lastIndexedAtMs,
    lastContentChangeAtMs: state.lastContentChangeAtMs,
    lastError: state.lastError,
    rebuildRequired: rebuildRequired(),
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const workspaceId = (url.searchParams.get('workspaceId') ?? '').trim()
  if (!workspaceId) throw new ApiError(400, 'A workspace is required')
  scopedWorkspace(req, workspaceId)
  return Response.json({
    ok: true,
    freshness: indexFreshness({ nowMs: Date.now() }),
    state: stateOf(),
    progress: rebuildProgressOf({ workspaceId }),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const { workspaceId, offset, limit } = await readJson(req, postSchema)
  scopedWorkspace(req, workspaceId)
  const progress = rebuildIndexChunk({ workspaceId, offset, limit, nowMs: Date.now() })
  return Response.json({ ok: true, progress, event: 'search.reindexed' })
})
