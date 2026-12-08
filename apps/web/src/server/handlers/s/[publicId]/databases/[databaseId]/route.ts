/**
 * GET /api/s/:publicId/databases/:databaseId?offset=&search= — one page of a published table
 * (SIT-003). Public: the address is the capability. Search is an interaction, so a view-mode
 * site ignores the parameter (SIT-002); pagination is reading and always works.
 */
import '../../public-site-lane-catalogs'
import { z } from 'zod'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { SITE_DATABASE_LIMITS, visitorMay } from '@learning-hub/core/sites'
import { readQuery, withRoute } from '@/lib/api'
import { notFound } from '../../../../sites/guard'

export const access = { public: true, scope: 'possession' } as const

const querySchema = z.object({
  offset: z.coerce.number().int().min(0).optional(),
  limit: z.coerce.number().int().min(1).max(SITE_DATABASE_LIMITS.maxRows).optional(),
  search: z.string().max(4096).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  const publicId = decodeURIComponent(segments[segments.indexOf('s') + 1] ?? '')
  const databaseId = decodeURIComponent(segments[segments.indexOf('databases') + 1] ?? '')
  const site = sitesRepo.siteByPublicId(publicId)
  if (!site) return notFound()
  const query = readQuery(req, querySchema)
  // A view-mode site is read only: the search parameter is dropped, never answered with an error.
  const search =
    query.search !== undefined &&
    visitorMay(site.mode, { signedIn: false, editor: false }, 'filter')
      ? query.search
      : undefined
  const table = sitesRepo.readPublicDatabase(publicId, databaseId, {
    ...(query.offset !== undefined ? { offset: query.offset } : {}),
    ...(query.limit !== undefined ? { limit: query.limit } : {}),
    ...(search !== undefined ? { search } : {}),
  })
  if (!table) return notFound()
  return Response.json(
    { table },
    { headers: { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } },
  )
})
