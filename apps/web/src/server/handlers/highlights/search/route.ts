/**
 * GET /api/highlights/search?q=...&limit=50 (ANN-011)
 * Quote, note and source title together, with the shared Arabic and Latin folding. Each hit
 * carries ranges in the original text and a snippet. The spec's `GET /api/search?kinds=annotation`
 * is not wired here: that route belongs to the global search slice, which can call this one.
 */
import { z } from 'zod'
import { searchAnnotations } from '@learning-hub/core/annotations/search'
import { listAnnotations } from '@learning-hub/db/repos/annotations'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourcesWorkspace } from '@/server/handlers/reading/_workspace'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const params = z.object({
  q: z.string().max(200),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const parsed = params.safeParse(Object.fromEntries(new URL(req.url).searchParams))
  if (!parsed.success) throw new ApiError(400, parsed.error.issues[0]?.message ?? 'invalid query')
  // Search reads the caller's own highlights (#6433): a highlight's workspace is its source's, so a
  // query cannot match text from another workspace.
  return Response.json({
    hits: searchAnnotations(
      listAnnotations({ workspaceId: sourcesWorkspace(principal) }),
      parsed.data.q,
      parsed.data.limit,
    ),
  })
})
