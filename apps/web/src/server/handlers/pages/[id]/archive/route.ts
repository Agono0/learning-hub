import { z } from 'zod'
import { archiveStoredPage } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../../route'
const schema = z.object({ archived: z.boolean() }).strict()
export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  const body = await readJson(req, schema)
  return pageAction(() =>
    Response.json({ page: archiveStoredPage(id, pageScope(req), body.archived) }),
  )
})
