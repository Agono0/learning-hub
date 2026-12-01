/**
 * POST /api/forms/:id/versions/:versionId/restore (FFM-008 rules 4 and 10):
 * writes a NEW version with the old content and keeps every version in
 * between. Fields whose property is gone come back flagged and the form
 * moves to `broken`; the response lists them.
 */
import { z } from 'zod'
import { getForm, restoreFormVersion } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, notFound, segmentAfter } from '../../../../guard'

const bodySchema = z.object({ actorId: z.string().trim().min(1).max(200) })

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { id } = formParams(req)
  if (!getForm(id)) return notFound()
  const { actorId } = await readJson(req, bodySchema)
  const result = restoreFormVersion(id, segmentAfter(req, 'versions'), actorId)
  if (!result) return notFound()
  return Response.json(
    {
      versionId: result.version.id,
      brokenFieldIds: result.brokenFieldIds,
      state: getForm(id)!.state,
    },
    { status: 201 },
  )
})
