/**
 * POST /api/vault/history/sync — a device hands over the versions this item does not hold yet.
 *
 * This is the route the first unlock calls, and the one every save, restore and prune calls after it.
 * A device says what its history is; the server writes the versions it does not have, skips the ones
 * it does, and applies the count it holds. Idempotent by version number, so a retry after a dropped
 * connection writes nothing twice and two devices that agree on numbering cannot fork the list.
 *
 * The count is enforced here and not by the caller (ENC-381 rule 1, ENC-1079 rule 1): the limit in
 * force is the one stored for this person, the oldest unpinned versions beyond it are destroyed in
 * the same transaction, and the answer says which ones went and why the count is not the number the
 * device asked for. A sync that let the client decide would be a sync that keeps 500 versions of
 * anything for a client that asked nicely.
 *
 * A version that arrives pinned is pinned by the store against the pin limit, never trusted: a
 * device could otherwise pin a hundred versions by sending them pinned instead of asking. The ones
 * the limit refused are listed in `pinRefused`, so a device can tell a pin that landed from one that
 * did not instead of showing a badge the database never wrote.
 */
import { historyLimit, syncItemVersions } from '@learning-hub/db/repos/vault-versions'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireVaultHistoryScope, syncBodySchema } from '../_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'vault.write',
} as const

export const POST = withRoute(async (req: Request) => {
  // Identity first: an anonymous caller is refused before its request is read, so the
  // shape of this route is not readable by asking it for a malformed one (#3305).
  requirePrincipal(req)
  const body = await readJson(req, syncBodySchema)
  const scope = requireVaultHistoryScope(req, 'vault.write', body.workspaceId ?? null)
  const ref = { workspaceId: scope.workspaceId, vaultId: body.vaultId, itemId: body.itemId }
  const limit = historyLimit(scope.actorId)
  const outcome = syncItemVersions(ref, body.versions, { limit: limit.limit })
  return Response.json({
    itemId: ref.itemId,
    imported: outcome.imported,
    skipped: outcome.skipped,
    // A number the store holds with a different body. Nothing was written for it: the answer names
    // it so a device can tell "the server has this" from "the server has something else here".
    conflicted: outcome.conflicted,
    pinned: outcome.pinned,
    pinRefused: outcome.pinRefused,
    dropped: outcome.dropped,
    overLimit: outcome.overLimit,
    count: outcome.count,
    limit: outcome.limit,
    limitRefusal: outcome.limitRefusal,
  })
})
