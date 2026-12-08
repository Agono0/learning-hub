/**
 * GET /api/print/capability?pageId= or ?deckId= - may this caller take this object out of the app?
 *
 * The print surface is a page that renders a client component, so there is no route behind it for a
 * credential check to attach to, and the file is assembled in the browser from content the browser
 * was already given. That left printing bounded by nothing: any signed-in reader of a workspace could
 * build the file, and the question of whether exporting should be bounded by reading or by something
 * narrower had no answer in the tree.
 *
 * The answer here is narrower, and it is the capability the catalog already declares for it -
 * `content.export`, "Take content out of the app as a file". Reading a page and taking a file of it
 * are two powers, and the second one leaves the app.
 *
 * The workspace is the printed object's own, never one named in the query: a URL can be pasted into
 * a tab whose console selection says something else, so the only answer that means anything is the
 * one about the row. `printedObjectOwner` is that lookup, and a row that does not exist gets the same
 * 404 an unreadable one does, so an id cannot be probed.
 *
 * A refusal is a 403 with `capability_missing`, which is what the print page treats as "off". It is
 * not a redirect and not an empty body: the page has one sentence to show and this is what tells it
 * to show that sentence.
 */
import { z } from 'zod'
import { LOCAL_WORKSPACE_ID } from '@learning-hub/db/repos/plans-usage'
import { printedObjectOwner } from '@learning-hub/db/repos/print-owner'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { loadMemberCapabilities } from '@learning-hub/db/repos/workspace-audit-trail'
import { hasCapability } from '@learning-hub/core/auth/index'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

/** The power that takes content out of the app. Declared in the catalog; asked by nothing until now. */
export const PRINT_CAPABILITY = 'content.export'

const querySchema = z.object({
  pageId: z.string().trim().min(1).max(200).optional(),
  deckId: z.coerce.number().int().positive().optional(),
})

type ActingPrincipal = Parameters<typeof requireWorkspaceMember>[0]

/**
 * Whether the caller may export from that workspace.
 *
 * A seat is not a role: the session's own capabilities carry the owner's `*` and nothing for anyone
 * else, so a member's powers have to be read from their member row in the workspace the row belongs
 * to - the same reading `sourceFor` does for the reading family. A key was translated from its
 * scopes when the principal was resolved, so it is asked about itself.
 */
function mayExport(principal: ActingPrincipal, workspaceId: string): boolean {
  if (principal.isOwner) return true
  if (workspaceId === LOCAL_WORKSPACE_ID) {
    // The install's own workspace has no `workspaces` row, so there is no seat to read: an unpinned
    // principal acts there, a key pinned to a tenant workspace does not.
    return principal.workspaceId === null || principal.workspaceId === LOCAL_WORKSPACE_ID
  }
  try {
    requireWorkspaceMember(principal, workspaceId)
  } catch {
    return false
  }
  if (principal.via === 'session') {
    const seat = loadMemberCapabilities(workspaceId, memberIdForActor(workspaceId, principal.actorId))
    return seat.active && hasCapability({ capabilities: seat.capabilities }, PRINT_CAPABILITY)
  }
  return hasCapability(principal, PRINT_CAPABILITY)
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const q = readQuery(req, querySchema)
  if ((q.pageId === undefined) === (q.deckId === undefined))
    throw new ApiError(400, 'Name a page or a deck', undefined, 'bad_request')

  const owner = printedObjectOwner({ pageId: q.pageId, deckId: q.deckId })
  if (owner === null) throw new ApiError(404, 'not found', undefined, 'not_found')

  const workspaceId = owner.workspaceId ?? LOCAL_WORKSPACE_ID
  if (!mayExport(principal, workspaceId))
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')

  return Response.json({ allowed: true, capability: PRINT_CAPABILITY, workspaceId })
})
