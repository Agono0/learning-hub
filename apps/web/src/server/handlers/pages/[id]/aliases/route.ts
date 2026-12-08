/**
 * Aliases a person gives a page (KNW-282, spec 05.15).
 *
 * GET    /api/pages/[id]/aliases?workspaceId=            the aliases this page owns, plus the cap
 * POST   /api/pages/[id]/aliases?workspaceId=  { alias }  add one
 * DELETE /api/pages/[id]/aliases?workspaceId=&alias=      remove one
 *
 * The rules are the core module's, not this route's: at most 20 aliases per page, 1 to 120
 * characters, no clash with another page's title or another page's alias. A clash answers 409 with
 * the page that owns the name, because a person needs to know which page took it.
 */
import { z } from 'zod'
import { ALIAS_MAX } from '@learning-hub/core/links/aliases'
import { addPageAlias, listPageAliases, removePageAlias } from '@learning-hub/db/repos/page-aliases'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const body = z.object({ alias: z.string().min(1).max(400) }).strict()
type Context = { params: Promise<{ id: string }> }

/** A refused alias is a bad request when the text itself is wrong, a conflict when the name is taken. */
const BAD_TEXT = new Set(['empty', 'too-long'])

export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = pageScope(req, 'content.read')
  return Response.json({
    aliases: listPageAliases({ workspaceId, pageId: id }),
    limit: ALIAS_MAX,
  })
})

export const POST = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = pageScope(req, 'content.edit')
  const input = await readJson(req, body)
  const check = addPageAlias({ workspaceId, pageId: id, alias: input.alias })
  if (!check.ok)
    return Response.json(
      {
        error: 'alias-refused',
        code: check.refused,
        detail: { owner: check.owner ?? null, limit: ALIAS_MAX },
      },
      { status: BAD_TEXT.has(check.refused) ? 400 : 409 },
    )
  return Response.json({ alias: check.alias, normalized: check.normalized, limit: ALIAS_MAX })
})

export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = pageScope(req, 'content.edit')
  const alias = new URL(req.url).searchParams.get('alias')
  if (alias === null || alias.trim() === '') throw new ApiError(400, 'alias is required')
  const result = removePageAlias({ workspaceId, pageId: id, alias })
  if (!result.removed) throw new ApiError(404, 'This page does not own that alias')
  return Response.json(result)
})
