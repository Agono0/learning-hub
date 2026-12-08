/**
 * POST /api/vault/history/limit — the count this person asks an item to keep.
 *
 * The number is stored with the server because the server is what applies it: a count that lived only
 * on the device was a count the store could ignore, which is how a device that asked for 500 kept 500
 * until something else pruned it. It is clamped to the range the rules allow (10 to 200, ENC-1079
 * rule 1) and the refusal that says why travels back with the stored number, so the surface that
 * asked can print the range instead of quietly showing a different count.
 *
 * Lowering the count drops nothing now (ENC-381 rule 7): the versions stay and the new count applies
 * as new ones arrive. Only a sync applies it, which is where a version is actually written.
 */
import { setHistoryLimit } from '@learning-hub/db/repos/vault-versions'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { limitBodySchema, requireVaultHistoryScope } from '../_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'vault.write',
} as const

export const POST = withRoute(async (req: Request) => {
  // Identity first: an anonymous caller is refused before its request is read, so the
  // shape of this route is not readable by asking it for a malformed one (#3305).
  requirePrincipal(req)
  const body = await readJson(req, limitBodySchema)
  const scope = requireVaultHistoryScope(req, 'vault.write', body.workspaceId ?? null)
  const state = setHistoryLimit(scope.actorId, body.limit)
  return Response.json({
    limit: state.limit,
    clamped: state.clamped,
    defaulted: state.defaulted,
    refusal: state.refusal,
    key: state.key,
    params: state.params,
  })
})
