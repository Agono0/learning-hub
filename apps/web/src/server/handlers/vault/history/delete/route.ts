/**
 * POST /api/vault/history/delete — every version of one item, deleted with the item (ENC-380 rule 6).
 *
 * Deleting an item deletes its history in the same operation, and there is no hidden history
 * afterwards: a restore of the item cannot reach a version the person believed they deleted. The
 * answer carries the count that went, because "0" and "12" are different outcomes and a screen that
 * cannot tell them apart cannot say what happened.
 *
 * The route deletes history and nothing else. It does not touch the item, which the device owns and
 * the server never held: this is the server's half of a deletion the device already performed, and a
 * caller that expected it to delete the item too would find the item still there.
 */
import { deleteItemHistory } from '@learning-hub/db/repos/vault-versions'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { deleteBodySchema, requireVaultHistoryScope } from '../_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'vault.write',
} as const

export const POST = withRoute(async (req: Request) => {
  // Identity first: an anonymous caller is refused before its request is read, so the
  // shape of this route is not readable by asking it for a malformed one (#3305).
  requirePrincipal(req)
  const body = await readJson(req, deleteBodySchema)
  const scope = requireVaultHistoryScope(req, 'vault.write', body.workspaceId ?? null)
  const deleted = deleteItemHistory({
    workspaceId: scope.workspaceId,
    vaultId: body.vaultId,
    itemId: body.itemId,
  })
  return Response.json({ itemId: body.itemId, deleted })
})
