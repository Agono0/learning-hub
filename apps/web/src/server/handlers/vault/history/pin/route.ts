/**
 * POST /api/vault/history/pin — pin or unpin one version, with the pin limit enforced here.
 *
 * The panel already refuses an eleventh pin before it reaches the store (ENC-381 rule 5), and that
 * refusal was the only one there was: a device that called the store directly, or a second device
 * that had not loaded the list, could pin past the limit and push a version out of the count it was
 * never part of. This route makes the same decision the panel makes, over the rows that actually
 * exist, and answers in the shape the panel already switches on: `refusal`, the key naming the
 * sentence, and the number the sentence prints.
 *
 * A refusal is a 200 with `pinned: false`, not an error status. It is an answer to a question the
 * person asked ("can this one be pinned?"), and the surface needs the sentence, not a failure.
 */
import { setVersionPin } from '@learning-hub/db/repos/vault-versions'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pinBodySchema, requireVaultHistoryScope } from '../_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'vault.write',
} as const

export const POST = withRoute(async (req: Request) => {
  // Identity first: an anonymous caller is refused before its request is read, so the
  // shape of this route is not readable by asking it for a malformed one (#3305).
  requirePrincipal(req)
  const body = await readJson(req, pinBodySchema)
  const scope = requireVaultHistoryScope(req, 'vault.write', body.workspaceId ?? null)
  const outcome = setVersionPin(
    { workspaceId: scope.workspaceId, vaultId: body.vaultId, itemId: body.itemId },
    body.version,
    body.pinned,
  )
  return Response.json({
    version: body.version,
    pinned: outcome.pinned,
    refusal: outcome.refusal,
    key: outcome.key,
    params: outcome.params,
    pinnedCount: outcome.pinnedCount,
  })
})
