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
 * one about the row. `printedObjectOwner` is that lookup.
 *
 * Three answers, and only one of them is about a row the caller may know exists. A row they may not
 * reach answers exactly what a row that does not exist answers - the same 404, the same body - so an
 * id cannot be probed; the first cut of this route answered 403 for "exists, but not yours", which
 * told a caller which ids exist in workspaces they cannot enter, and `deckId` is an integer, so that
 * was a walk from one upward. The house rule is the same one `requireSeat` states: id-addressed
 * resources keep their own 404, where "not yours" and "does not exist" are indistinguishable.
 *
 * A caller who is a member of that workspace and lacks the power gets a 403 with
 * `capability_missing`, which is what the print page treats as "off". It is not a redirect and not an
 * empty body: the page has one sentence to show and this is what tells it to show that sentence. The
 * 403 says nothing a member does not already know - it is their own workspace, and their own seat.
 *
 * The two refusals also cost the same. The seat question is asked on every request, with an empty
 * workspace when no row carries the id, so a missing id and an id the caller may not reach run the
 * same two reads in the same order rather than one read and two. That read is the app's own seat
 * rule (`actorOwnsOrBelongs`), not a copy of it written here; it branches once inside itself, so the
 * two are equal in what this route asks for, which is the part this route controls.
 */
import { z } from 'zod'
import { LOCAL_WORKSPACE_ID } from '@learning-hub/db/repos/plans-usage'
import { printedObjectOwner } from '@learning-hub/db/repos/print-owner'
import { principalLookup } from '@learning-hub/db/repos/owner-auth'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { loadMemberCapabilities } from '@learning-hub/db/repos/workspace-audit-trail'
import { hasCapability } from '@learning-hub/core/auth/index'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = { public: false, scope: 'workspace-member' } as const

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
type ExportAnswer =
  /** The caller may export this object. */
  | 'allow'
  /** The caller is a member here and their seat lacks the power: a 403 the page reads as "off". */
  | 'refuse'
  /** The caller may not reach this workspace, so this row is not theirs to know about: a 404. */
  | 'hidden'

function exportAnswer(
  principal: ActingPrincipal,
  workspaceId: string,
  reaches: boolean,
): ExportAnswer {
  if (principal.isOwner) return 'allow'
  if (workspaceId === LOCAL_WORKSPACE_ID) {
    // The install's own workspace has no `workspaces` row, so there is no seat to read: an unpinned
    // principal acts there, a key pinned to a tenant workspace does not.
    return principal.workspaceId === null || principal.workspaceId === LOCAL_WORKSPACE_ID
      ? 'allow'
      : 'hidden'
  }
  // Asked of the app's seat rule rather than by catching `requireWorkspaceMember`, because the
  // answer has to be known before the row is judged and the same read has to happen when there is
  // no row at all.
  if (!reaches) return 'hidden'
  try {
    requireWorkspaceMember(principal, workspaceId)
  } catch {
    return 'hidden'
  }
  if (principal.via === 'session') {
    const seat = loadMemberCapabilities(
      workspaceId,
      memberIdForActor(workspaceId, principal.actorId),
    )
    return seat.active && hasCapability({ capabilities: seat.capabilities }, PRINT_CAPABILITY)
      ? 'allow'
      : 'refuse'
  }
  return hasCapability(principal, PRINT_CAPABILITY) ? 'allow' : 'refuse'
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const q = readQuery(req, querySchema)
  if ((q.pageId === undefined) === (q.deckId === undefined))
    throw new ApiError(400, 'Name a page or a deck', undefined, 'bad_request')

  const owner = printedObjectOwner({ pageId: q.pageId, deckId: q.deckId })
  const workspaceId = owner === null ? null : (owner.workspaceId ?? LOCAL_WORKSPACE_ID)
  // One seat read on every request, the empty workspace standing in for the row that is not there.
  const reaches = principalLookup().actorOwnsOrBelongs(principal.actorId, workspaceId ?? '')
  if (owner === null || workspaceId === null)
    throw new ApiError(404, 'not found', undefined, 'not_found')

  const answer = exportAnswer(principal, workspaceId, reaches)
  if (answer === 'hidden') throw new ApiError(404, 'not found', undefined, 'not_found')
  if (answer === 'refuse') throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')

  return Response.json({ allowed: true, capability: PRINT_CAPABILITY, workspaceId })
})
