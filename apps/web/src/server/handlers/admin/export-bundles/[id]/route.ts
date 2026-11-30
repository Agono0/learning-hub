/** /api/admin/export-bundles/:id : PATCH pins or unpins a bundle (at most 3 pinned). */
import { z } from 'zod'
import { exportBundlesRepo } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { l7Guard } from '../../../l7-errors'

type Ctx = { params: Promise<{ id: string }> }
const idPart = z.string().trim().min(1).max(200)
const patchSchema = z.object({ workspaceId: idPart, actorId: idPart, pinned: z.boolean() })

export const PATCH = withRoute(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params
  const b = await readJson(req, patchSchema)
  const bundle = l7Guard(() => exportBundlesRepo.setPinned(b.workspaceId, b.actorId, id, b.pinned))
  return Response.json({ bundle })
})
