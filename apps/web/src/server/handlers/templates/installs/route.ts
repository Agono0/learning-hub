/**
 * /api/templates/installs: the installed copies of released templates (spec 49, VTB-450).
 *
 * GET                  lists every installed copy.
 * POST `{ id, install }`  saves (upserts) one installed copy and answers 201.
 * DELETE `?id=`        removes the copy and its update history, 404 when it is gone.
 */
import { z } from 'zod'
import { listTemplateInstalls, removeTemplateInstall, saveTemplateInstall } from '@learning-hub/db'
import type { InstalledTemplate } from '@learning-hub/core/template-package'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const deleteSchema = z.object({ id: z.string().min(1).max(120) })
const bodySchema = z.object({
  id: z.string().min(1).max(120),
  install: z.unknown(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  return Response.json({ installs: listTemplateInstalls() })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const record = saveTemplateInstall(body.id, body.install as InstalledTemplate)
  return Response.json({ ok: true, install: record }, { status: 201 })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { id } = readQuery(req, deleteSchema)
  if (!removeTemplateInstall(id)) throw new ApiError(404, 'installed copy not found')
  return Response.json({ ok: true })
})
