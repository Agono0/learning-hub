/**
 * GET /api/highlights?states=new,kept&card=linked|unlinked&from=YYYY-MM-DD&to=YYYY-MM-DD&sourceId=n
 * All highlights joined with their source, filtered, with a count per filter option (ANN-005).
 * Read-only. Bulk edits live in /api/highlights/bulk.
 */
import { countAnnotations, filterAnnotations } from '@learning-hub/core/annotations/filter'
import { listAnnotations } from '@learning-hub/db/repos/annotations'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourcesWorkspace } from '@/server/handlers/reading/_workspace'
import { filterFromUrl } from './query'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const filter = filterFromUrl(new URL(req.url))
  // The list is the caller's highlights (#6433): a highlight's workspace is its source's, so the
  // read is scoped the way the reading family scopes its own, and a workspace's list no longer
  // carries every other workspace's rows in its counts.
  const all = listAnnotations({ workspaceId: sourcesWorkspace(principal) })
  return Response.json({
    highlights: filterAnnotations(all, filter),
    counts: countAnnotations(all, filter),
    total: all.length,
  })
})
