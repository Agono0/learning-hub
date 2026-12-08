/**
 * Resolve a page slug (spec 04 PGS-366).
 *
 * GET /api/pages/slugs?workspaceId=&slug=   which page the slug lands on, and whether it is a redirect
 */
import { z } from 'zod'
import { resolveStoredPageSlug } from '@learning-hub/db/repos/page-slugs'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const query = z.object({ workspaceId: z.string().optional(), slug: z.string() }).strict()

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req, 'content.read')
  const { slug } = readQuery(req, query)
  const hit = resolveStoredPageSlug(workspaceId, slug)
  return Response.json(hit ?? { pageId: null, redirect: false })
})
