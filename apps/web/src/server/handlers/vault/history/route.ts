/**
 * GET /api/vault/history — one item's version list, metadata only (spec 27.39 ENC-384).
 *
 * The list is what the panel draws and all it is allowed to draw: version, author, save time and a
 * size band. No preview, no exact length, no field value and no body: a version list that leaked one
 * line of the content would undo the vault for every item that has a history.
 *
 * The count in force travels with the list because the header states it before the panel is opened
 * (ENC-384 rule 7), and because the count is the server's: a device that asked for 500 versions is
 * told here that it keeps 200 and which range the rules allow (ENC-1079 rule 1), rather than finding
 * out when a version it expected has gone.
 *
 * Why a device asks at all: the panel used to read the device-local store, so a person on a second
 * device, or one who restored this one, saw a different history from the one that exists. This route
 * is the answer both of them read.
 */
import {
  versionCountHeader,
  versionListPage,
  type VersionRecord,
} from '@learning-hub/core/private-vault/versions'
import { itemHistory, toVersionRecord } from '@learning-hub/db/repos/vault-versions'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { itemQuerySchema, requireVaultHistoryScope } from './_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'vault.read',
} as const

export const GET = withRoute(async (req: Request) => {
  // Identity first: an anonymous caller is refused before its request is read, so the
  // shape of this route is not readable by asking it for a malformed one (#3305).
  requirePrincipal(req)
  const query = readQuery(req, itemQuerySchema)
  const scope = requireVaultHistoryScope(req, 'vault.read', query.workspaceId ?? null)
  const ref = {
    workspaceId: scope.workspaceId,
    vaultId: query.vaultId,
    itemId: query.itemId,
  }
  const history = itemHistory(ref, scope.actorId)
  const records: VersionRecord[] = history.rows.map(toVersionRecord)
  const page = versionListPage({ versions: records, page: query.page ?? 1 })
  // The pin flag is not part of the list entry the core draws (it is a policy type, not a row), and
  // the panel draws a pinned badge from it, so it is added here from the row itself.
  const pinnedByVersion = new Map(history.rows.map((row) => [row.version, row.pinned === 1]))
  return Response.json({
    itemId: ref.itemId,
    count: versionCountHeader(records).count,
    pinned: history.pinned,
    limit: history.limit.limit,
    limitStored: history.limit.stored,
    limitRefusal: history.limit.refusal,
    limitKey: history.limit.key,
    limitParams: history.limit.params,
    page: page.page,
    pages: page.pages,
    pageSize: page.pageSize,
    entries: page.entries.map((entry) => ({
      ...entry,
      pinned: pinnedByVersion.get(entry.version) === true,
    })),
    /** Stated in the payload so a caller cannot mistake the list for a body fetch. */
    carriesContent: false as const,
  })
})
