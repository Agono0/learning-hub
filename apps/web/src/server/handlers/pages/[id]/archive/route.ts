import { z } from 'zod'
import { archiveStoredPage } from '@learning-hub/db/repos/pages'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const schema = z.object({ archived: z.boolean() }).strict()
export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const body = await readJson(req, schema)
  return pageAction(() =>
    Response.json({ page: archiveStoredPage(id, pageScope(req, 'content.edit'), body.archived) }),
  )
})
