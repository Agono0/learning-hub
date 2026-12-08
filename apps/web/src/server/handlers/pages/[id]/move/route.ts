import { z } from 'zod'
import { changeStoredPageTree } from '@learning-hub/db/repos/pages'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const body = await readJson(
    req,
    z
      .object({ parentId: z.string().nullable(), index: z.number().int().nonnegative().optional() })
      .strict(),
  )
  return pageAction(() =>
    Response.json(
      changeStoredPageTree(id, pageScope(req, 'content.edit'), { kind: 'move', ...body }),
    ),
  )
})
