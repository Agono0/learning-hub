/**
 * GET /api/pages/outdated?workspaceId=  pages past their review interval, longest overdue first
 * (spec 04.35 PGS-463 rule 5). Reading the list also marks those pages outdated.
 */
import { listOutdatedPages } from '@learning-hub/db/repos/page-workflow'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  requirePrincipal(req, { workspaceId })
  return Response.json({ pages: listOutdatedPages(workspaceId) })
})
