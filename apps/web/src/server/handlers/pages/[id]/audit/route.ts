/**
 * The audit log of one page (spec 04 PGS-560 to PGS-562).
 *
 * GET /api/pages/[id]/audit?workspaceId=&limit=&before=
 */
import { z } from 'zod'
import { listPageAudit } from '@learning-hub/db/repos/page-audit'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const query = z
  .object({
    workspaceId: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(200).optional(),
    before: z.coerce.number().int().optional(),
  })
  .strict()
type Context = { params: Promise<{ id: string }> }

export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  pageScope(req, 'content.read')
  const { limit, before } = readQuery(req, query)
  return Response.json({ entries: listPageAudit(id, { limit, before }) })
})
