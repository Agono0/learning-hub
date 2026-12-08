/**
 * POST /api/forms/:id/versions/:versionId/restore (FFM-008 rules 4 and 10):
 * writes a NEW version with the old content and keeps every version in
 * between. Fields whose property is gone come back flagged and the form
 * moves to `broken`; the response lists them.
 */
import { z } from 'zod'
import { getFormInWorkspace, restoreFormVersion } from '@learning-hub/db/repos/forms'
import { readJson, withRoute } from '@/lib/api'
import { assertClaim, requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { formScopeFor, notFound, segmentAfter } from '../../../../guard'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({ actorId: z.string().trim().min(1).max(200) })

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const form = formScopeFor(principal, req)?.form ?? null
  if (!form) return notFound()
  const id = form.id
  const { actorId } = await readJson(req, bodySchema)
  assertClaim(principal, actorId, { required: true })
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
