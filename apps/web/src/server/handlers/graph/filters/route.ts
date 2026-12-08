/**
 * Saved graph filters (spec 05.22 KNW-360 data).
 *
 * GET  /api/graph/filters?workspaceId=  the caller's filters plus workspace-shared ones.
 * POST /api/graph/filters?workspaceId=  { name, filter, scope? }  Save a filter by name.
 */
import { z } from 'zod'
import { listGraphFilters, saveGraphFilter } from '@learning-hub/db/repos/graph-presets'
import { readJson, withRoute } from '@/lib/api'
import { mapProblem, pageScope } from '../_shared'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const bodySchema = z
  .object({
    name: z.string().max(200),
    filter: z.unknown(),
    scope: z.enum(['personal', 'workspace']).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  pageScope(req, 'content.read')
  return Response.json({ filters: listGraphFilters(principal.actorId) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  pageScope(req, 'content.read')
  const body = await readJson(req, bodySchema)
  try {
    const filter = saveGraphFilter({
      ownerId: principal.actorId,
      name: body.name,
      filter: body.filter,
      scope: body.scope,
    })
    return Response.json({ filter }, { status: 201 })
  } catch (err) {
    mapProblem(err)
  }
})
