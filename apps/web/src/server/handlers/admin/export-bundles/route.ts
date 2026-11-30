/**
 * /api/admin/export-bundles : GET lists the workspace's bundles (newest first, at most 20,
 * expired ones kept as records without bytes), POST makes one now ("Run an export now").
 * Owner only; the repo enforces it, so a non-owner gets the stable `not_owner` answer.
 */
import { z } from 'zod'
import { exportBundlesRepo } from '@learning-hub/db'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { l7Guard } from '../../l7-errors'

const idPart = z.string().trim().min(1).max(200)
const querySchema = z.object({ workspaceId: idPart, actorId: idPart })

export const GET = withRoute(async (req: Request) => {
  const { workspaceId, actorId } = readQuery(req, querySchema)
  const bundles = l7Guard(() => exportBundlesRepo.listBundles(workspaceId, actorId))
  return Response.json({ bundles })
})

export const POST = withRoute(async (req: Request) => {
  const b = await readJson(req, querySchema)
  const bundle = l7Guard(() => exportBundlesRepo.createBundle(b.workspaceId, b.actorId))
  return Response.json({ bundle }, { status: 201 })
})
