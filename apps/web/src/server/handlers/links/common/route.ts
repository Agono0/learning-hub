/** GET /api/links/common?workspaceId=&a=&b=  pages both pages are linked with, either direction. */
import { storedCommonNeighbours } from '@learning-hub/db/repos/link-analytics'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { guard, pageIdParam, pageScope } from '../_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const a = pageIdParam(req, 'a')
  const b = pageIdParam(req, 'b')
  return Response.json({ common: guard(() => storedCommonNeighbours(workspaceId, a, b)) })
})
