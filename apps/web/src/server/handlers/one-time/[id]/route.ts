/**
 * /api/one-time/[id] — the creator's view and revocation (spec 27.55 and 27.99).
 *
 * GET answers the state, the count and the time of the last read, and never a reader identity
 * (ENC-543 rule 3). DELETE revokes, which removes the wrapped key on the service and makes the
 * fragment useless (ENC-541 rule 4).
 *
 * Access: requirePrincipal is the first call on both methods, and the row is looked up by the
 * principal's actor id, so another owner's secret is the same as one that does not exist.
 */
import { oneTimeSecretStatus, revokeOneTimeSecret } from '@learning-hub/db/repos/one-time-secrets'
import { ApiError, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { oneTimeId } from '../_shared'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.read'],
} as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const id = oneTimeId(req)
  if (!id) throw new ApiError(400, 'Invalid id', undefined, 'bad_id')
  const status = oneTimeSecretStatus(principal.actorId, id)
  if (!status) throw new ApiError(404, 'Not found', undefined, 'not_found')
  return Response.json({ ok: true, status })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.delete')
  const id = oneTimeId(req)
  if (!id) throw new ApiError(400, 'Invalid id', undefined, 'bad_id')
  const res = revokeOneTimeSecret(principal.actorId, id)
  if (!res.ok) throw new ApiError(404, 'Not found', undefined, 'not_found')
  return Response.json({ ok: true })
})
