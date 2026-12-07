/**
 * POST /api/forms/:id/versions/:versionId/restore (FFM-008 rules 4 and 10):
 * writes a NEW version with the old content and keeps every version in
 * between. Fields whose property is gone come back flagged and the form
 * moves to `broken`; the response lists them.
 */
import { z } from 'zod'
import { getFormInWorkspace, restoreFormVersion } from '@learning-hub/db/repos/forms'
import { readJson, withRoute } from '@/lib/api'
import { assertClaim, requireKeyHolds } from '@/lib/auth'
import { formScope, notFound, segmentAfter } from '../../../../guard'

const bodySchema = z.object({ actorId: z.string().trim().min(1).max(200) })

export const POST = withRoute(async (req: Request) => {
  const scope = formScope(req)
  if (!scope) return notFound()
  const { principal, form } = scope
  requireKeyHolds(principal, 'content.edit')
  const id = form.id
  const { actorId } = await readJson(req, bodySchema)
  assertClaim(principal, actorId)
  const result = restoreFormVersion(id, segmentAfter(req, 'versions'), actorId)
  if (!result) return notFound()
  return Response.json(
    {
      versionId: result.version.id,
      brokenFieldIds: result.brokenFieldIds,
      state: getFormInWorkspace(id, form.workspaceId)!.state,
    },
    { status: 201 },
  )
})
