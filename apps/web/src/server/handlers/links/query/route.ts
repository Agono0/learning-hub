/**
 * GET /api/links/query?workspaceId=&pageId=&direction=in|out|both&depth=1..5&types=link,embed&limit=
 * Graph query from one page (spec 05 KNW-080, KNW-362): the pages within depth links, nearest first,
 * with how many shortest paths reach each. 400 for a bad depth or direction, 404 for an unknown page.
 */
import { z } from 'zod'
import { storedLinkQuery } from '@learning-hub/db/repos/link-analytics'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requirePageAccess } from '../../pages/_collab'
import { guard, pageIdParam, pageScope } from '../_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const types = z.array(z.enum(['link', 'embed', 'mention']))

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const from = pageIdParam(req)
  // The graph is walked from a page named in the query, so the seat `pageScope` proved is the
  // workspace's and not that page's. Ask for the page before walking from it: the result carries
  // the titles of the pages it reaches.
  requirePageAccess(principal, workspaceId, from, 'content.read', 'read')
  const params = new URL(req.url).searchParams
  const depth = Number(params.get('depth') ?? '1')
  const direction = (params.get('direction') ?? 'both') as 'in' | 'out' | 'both'
  const parsedTypes = types.safeParse((params.get('types') ?? '').split(',').filter(Boolean))
  if (!parsedTypes.success) throw new ApiError(400, 'types must be link, embed or mention')
  const rawLimit = params.get('limit')
  const limit = rawLimit === null ? undefined : Number(rawLimit)
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > 5000)) {
    throw new ApiError(400, 'limit must be a whole number from 1 to 5000')
  }
  // Every node in the answer is a page id and a title, so the reader is handed the graph as they
  // may see it: the walk still runs over the whole workspace, and what it names is bounded.
  const result = guard(() =>
    storedLinkQuery(
      workspaceId,
      { from, direction, depth, types: parsedTypes.data, limit },
      { readerId: principal.actorId },
    ),
  )
  return Response.json(result)
})
