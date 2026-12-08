/**
 * /api/capture/sources/[id]/attach (spec 17.29, REF-001 rule 3: the attached items list).
 *
 * POST { captureIds } -> { ok, source }: attach captures to a source. Ids already attached stay
 * once; 404 for an unknown or deleted source.
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.rules' } as const

type Ctx = { params: Promise<{ id: string }> }

const postSchema = z.object({ captureIds: z.array(z.number().int().positive()).min(1).max(500) })

export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'capture.rules' })
  const id = Number((await ctx.params).id)
  if (!Number.isInteger(id) || id <= 0)
    return Response.json({ error: 'Invalid id' }, { status: 400 })
  const { captureIds } = await readJson(req, postSchema)
  const result = captureOrganizeRepo.attachCaptures(id, captureIds)
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ ok: true, source: result.value })
})
