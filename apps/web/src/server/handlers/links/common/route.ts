/** GET /api/links/common?workspaceId=&a=&b=  pages both pages are linked with, either direction. */
import { storedCommonNeighbours } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { guard, pageIdParam, pageScope } from '../_shared'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req)
  const a = pageIdParam(req, 'a')
  const b = pageIdParam(req, 'b')
  return Response.json({ common: guard(() => storedCommonNeighbours(workspaceId, a, b)) })
})
