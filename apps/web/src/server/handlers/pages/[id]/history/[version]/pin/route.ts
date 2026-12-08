import { z } from 'zod'
import { pinStoredPageVersion, unpinStoredPageVersion } from '@learning-hub/db/repos/page-history'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../../route'
import { historyAction, parseVersion } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const body = z.object({ name: z.string().max(60).nullable().optional() }).strict()
type Context = { params: Promise<{ id: string; version: string }> }

export const POST = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, {
    workspaceId: new URL(req.url).searchParams.get('workspaceId') ?? undefined,
  })
  const { id, version } = await ctx.params
  const { name } = await readJson(req, body)
  return historyAction(() =>
    Response.json(
      pinStoredPageVersion(id, pageScope(req, 'content.edit'), parseVersion(version), name ?? null),
    ),
  )
})
export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, {
    workspaceId: new URL(req.url).searchParams.get('workspaceId') ?? undefined,
  })
  const { id, version } = await ctx.params
  return historyAction(() =>
    Response.json(
      unpinStoredPageVersion(id, pageScope(req, 'content.edit'), parseVersion(version)),
    ),
  )
})
