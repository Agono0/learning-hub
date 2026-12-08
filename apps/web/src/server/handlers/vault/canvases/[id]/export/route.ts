/** GET /api/vault/canvases/:id/export?workspaceId=... : the canvas as a JSON Canvas `.canvas` file. */
import { exportStoredCanvas } from '@learning-hub/db/repos/vault'
import { contentDisposition } from '@learning-hub/core/export'
import { safeSegment } from '@learning-hub/core/vault/index'
import { withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../../../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  return pageAction(() => {
    const out = exportStoredCanvas(id, pageScope(req, 'content.read'))
    return new Response(out.text, {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'content-disposition': contentDisposition(`${safeSegment(out.title, 'Canvas')}.canvas`),
        'x-content-type-options': 'nosniff',
        'cache-control': 'no-store',
      },
    })
  })
})
