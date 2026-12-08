/**
 * PATCH /api/forms/:id/deletion-requests/:requestId — the owner decides:
 * `delete` removes the response, `decline` keeps it. Both are logged.
 */
import { z } from 'zod'
import { getForm, resolveDeletionRequest } from '@learning-hub/db/repos/forms'
import { readJson, withRoute } from '@/lib/api'
import { assertClaim, requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { formParams, getOwnedForm, notFound, segmentAfter } from '../../../guard'

const bodySchema = z.object({
  actorId: z.string().trim().min(1).max(200),
  decision: z.enum(['delete', 'decline']),
})

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.delete')
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  const { actorId, decision } = await readJson(req, bodySchema)
  assertClaim(principal, actorId, { required: true })
  const done = resolveDeletionRequest(id, segmentAfter(req, 'deletion-requests'), decision, actorId)
  if (!done) return notFound()
  return Response.json({ requestId: done.id, status: done.status })
})
