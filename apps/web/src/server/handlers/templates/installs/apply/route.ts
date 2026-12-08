/**
 * /api/templates/installs/apply: apply a stored release to an installed copy (spec 49, VTB-510).
 *
 * POST `{ installId, version }` runs the per-field merge that keeps learner work, in one
 * transaction with its update record. Answers the merge result; a repeat of the same version
 * applies nothing (`applied: false`). Unknown install or release is a 404, a refused merge
 * (downgrade, different template) is a 400.
 */
import { z } from 'zod'
import { applyTemplateUpdate } from '@learning-hub/db/repos/template-builder'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({
  installId: z.string().min(1).max(120),
  version: z.string().trim().min(1).max(40),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  const result = applyTemplateUpdate(body.installId, body.version)
  if (!result.ok) {
    throw new ApiError(result.code === 'not-found' ? 404 : 400, result.message, {
      code: result.code,
    })
  }
  return Response.json(result)
})
