/**
 * GET /api/highlights?states=new,kept&card=linked|unlinked&from=YYYY-MM-DD&to=YYYY-MM-DD&sourceId=n
 * All highlights joined with their source, filtered, with a count per filter option (ANN-005).
 * Read-only. Bulk edits live in /api/highlights/bulk.
 */
import { countAnnotations, filterAnnotations } from '@learning-hub/core/annotations/filter'
import { listAnnotations } from '@learning-hub/db/repos/annotations'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { filterFromUrl } from './query'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const filter = filterFromUrl(new URL(req.url))
  const all = listAnnotations()
  return Response.json({
    highlights: filterAnnotations(all, filter),
    counts: countAnnotations(all, filter),
    total: all.length,
  })
})
