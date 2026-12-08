/**
 * GET /api/vault/history/body — one sealed version, fetched the first time it is opened (ENC-388).
 *
 * A restored device gets the list and nothing else; a body is fetched on demand, one version at a
 * time, and it arrives as ciphertext the server cannot open. The response is the row's four opaque
 * strings and the format tag the device binds into its associated data, so a row moved to another
 * item, or renumbered, fails at the device rather than opening as different content (ENC-380 rule 2).
 *
 * A version that is not there answers 404 with its own code. It is not an empty body: a caller that
 * read an empty body as "this version was empty" would show a blank where content existed.
 */
import { SEALED_VERSION_FORMAT } from '@learning-hub/core/private-vault/versions'
import { getItemVersion } from '@learning-hub/db/repos/vault-versions'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireVaultHistoryScope, versionQuerySchema } from '../_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'vault.read',
} as const

export const GET = withRoute(async (req: Request) => {
  // Identity first: an anonymous caller is refused before its request is read, so the
  // shape of this route is not readable by asking it for a malformed one (#3305).
  requirePrincipal(req)
  const query = readQuery(req, versionQuerySchema)
  const scope = requireVaultHistoryScope(req, 'vault.read', query.workspaceId ?? null)
  const row = getItemVersion(
    { workspaceId: scope.workspaceId, vaultId: query.vaultId, itemId: query.itemId },
    query.version,
  )
  if (!row) throw new ApiError(404, 'That version is not here', undefined, 'vault.version_missing')
  return Response.json({
    itemId: row.itemId,
    version: row.version,
    savedAt: row.savedAt,
    bytes: row.bytes,
    sealed: {
      v: SEALED_VERSION_FORMAT,
      iv: row.iv,
      ciphertext: row.ciphertext,
      wrappedKey: { iv: row.wrappedKeyIv, wrapped: row.wrappedKey },
    },
  })
})
