/**
 * POST /api/themes/collections/:id/install — installs one theme from a collection (MKT-1400).
 *
 * One theme at a time, and only a theme the collection lists. A collection is not installed as a whole:
 * what it promises is the order a person put its themes in, not a bundle that arrives at once.
 */
import { z } from 'zod'
import { installFromCollection } from '@learning-hub/db/repos/theme-collections'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({ themeId: z.string().min(1) })

const STATUS: Record<string, number> = {
  not_found: 404,
  not_a_theme: 422,
  stored_invalid: 422,
}

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const body = await readJson(req, bodySchema)
  const installed = installFromCollection(id, body.themeId)
  if (!installed.ok) {
    const error = installed.error
    return Response.json(
      { error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )
  }
  return Response.json({
    installed: true,
    themeId: installed.themeId,
    installs: installed.installs,
  })
})
