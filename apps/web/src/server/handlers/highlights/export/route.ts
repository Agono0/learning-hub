/**
 * GET /api/highlights/export?format=markdown|csv|citations plus the filters of /api/highlights
 * and an optional ids=1,2,3 (ANN-009). Returns the file with a download name. The rows are the
 * caller's own: a highlight's workspace is its source's, so the read is scoped the way the reading
 * family scopes its own, and `ids` can only narrow that set.
 */
import { ANNOTATION_EXPORT_TYPES, exportAnnotations } from '@learning-hub/core/annotations/export'
import { filterAnnotations } from '@learning-hub/core/annotations/filter'
import { listAnnotations } from '@learning-hub/db/repos/annotations'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourcesWorkspace } from '@/server/handlers/reading/_workspace'
import { filterFromUrl } from '../query'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const format = url.searchParams.get('format') ?? 'markdown'
  if (format !== 'markdown' && format !== 'csv' && format !== 'citations') {
    throw new ApiError(400, 'format must be markdown, csv or citations')
  }
  const idParam = url.searchParams.get('ids')
  let ids: Set<number> | null = null
  if (idParam) {
    const parts = idParam.split(',').filter(Boolean).map(Number)
    if (parts.length > 5000 || parts.some((n) => !Number.isInteger(n) || n <= 0)) {
      throw new ApiError(400, 'ids must be positive integers, at most 5000')
    }
    ids = new Set(parts)
  }
  // The rows are the caller's own (#6433): a highlight's workspace is its source's. `ids` narrows
  // that set; it cannot widen it, because the read it filters no longer reaches another workspace.
  const rows = filterAnnotations(
    listAnnotations({ workspaceId: sourcesWorkspace(principal) }),
    filterFromUrl(url),
  ).filter((a) => !ids || ids.has(a.id))
  const { mime, ext } = ANNOTATION_EXPORT_TYPES[format]
  return new Response(exportAnnotations(rows, format), {
    headers: {
      'content-type': mime,
      'content-disposition': `attachment; filename="highlights-${format}.${ext}"`,
      'cache-control': 'no-store',
    },
  })
})
