/**
 * Which source row a request may act on.
 *
 * The reading family's routes name a capability and then act on whatever id they are handed, so the
 * capability answers "may this credential act at all" and nothing answers "on which row". This is
 * the interim answer for the routes that carry a caller-supplied id: the row's workspace decides.
 *
 * A row the caller may not act on and a row that does not exist get the same 404, so the answer
 * cannot be used to learn which ids exist.
 *
 * The cost, stated plainly, because it is real: a source row's workspace defaults to `'local'`
 * (`packages/db/src/schema/03-reading-pipeline.ts`), the install's own workspace, which has no row
 * in `workspaces`. An unpinned session or key acts there; a key pinned to a tenant workspace does
 * not - including on a source that key created itself, because the create path does not stamp the
 * caller's workspace yet. On a single-workspace install every source is `'local'` and every caller
 * is the owner's session, so nothing legitimate is refused there.
 */
import { LOCAL_WORKSPACE_ID } from '@learning-hub/db/repos/plans-usage'
import { getSource, sourceWorkspaceOf, type SourceRow } from '@learning-hub/db/repos/reading'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { loadMemberCapabilities } from '@learning-hub/db/repos/workspace-audit-trail'
import { hasCapability } from '@learning-hub/core/auth/index'
import { ApiError } from '@/lib/api'
import { requireWorkspaceMember } from '@/lib/auth'

type ActingPrincipal = Parameters<typeof requireWorkspaceMember>[0]

const notFound = () => new ApiError(404, 'not found', undefined, 'not_found')

function mayActIn(principal: ActingPrincipal, workspaceId: string): boolean {
  // The install's own workspace has no `workspaces` row, so the seat lookup below cannot answer for
  // it: an unpinned principal acts there, a key pinned to a tenant workspace does not.
  if (workspaceId === LOCAL_WORKSPACE_ID)
    return principal.workspaceId === null || principal.workspaceId === LOCAL_WORKSPACE_ID
  try {
    requireWorkspaceMember(principal, workspaceId)
    return true
  } catch {
    return false
  }
}

/** What a reading route asks for. The names are the capability names the routes already used. */
export type ReadingNeed = 'content.read' | 'content.edit' | 'content.delete' | 'reading.read'

/**
 * Whether the caller may DO this in the row's workspace.
 *
 * A seat is not a role: a member's seat says they belong to the workspace, and their role says
 * what they may do there. A member session carries no capabilities of its own - the resolver gives
 * the owner `*` and everyone else none, on purpose, so nothing can widen a member's reach at the
 * identity seam - which is why the capability has to be read from their member row here, in the
 * workspace the row belongs to. A key was already translated from its scopes into capabilities
 * when the principal was resolved, so it is asked the same question about itself.
 */
function mayDo(principal: ActingPrincipal, workspaceId: string, need: ReadingNeed): boolean {
  if (principal.isOwner) return true
  if (principal.via === 'session') {
    const seat = loadMemberCapabilities(
      workspaceId,
      memberIdForActor(workspaceId, principal.actorId),
    )
    return seat.active && hasCapability({ capabilities: seat.capabilities }, need)
  }
  return hasCapability(principal, need)
}

/**
 * The row the id names, or the same 404 a missing row gets.
 *
 * A member session is admitted here and decided by its seat and role in the row's workspace: the
 * routes cannot ask for the capability up front, because the workspace is the row's, not the
 * request's, and a capability check before the row is read refuses every member before their seat
 * is ever consulted (a member of a workspace could not read its own sources). Crossing into a workspace the caller has no seat in stays the 404 a
 * missing row gets, so the answer cannot be used to learn which ids exist.
 */
export function sourceFor(
  principal: ActingPrincipal,
  sourceId: number,
  need: ReadingNeed = 'content.read',
): SourceRow {
  // The row's workspace is read first and is the scope of everything after it: `sourceWorkspaceOf`
  // answers the id's workspace and never its content, and `getSource` is given that workspace, so
  // the read here and every write that follows share one scope by construction (the required
  // argument is what makes forgetting one impossible). A missing row and a row in someone else's
  // workspace get the same 404, so neither answer says which ids exist.
  const workspaceId = sourceWorkspaceOf(sourceId)
  if (workspaceId === null) throw notFound()
  if (!mayActIn(principal, workspaceId)) throw notFound()
  const source = getSource(sourceId, { workspaceId })
  if (!source) throw notFound()
  if (!mayDo(principal, workspaceId, need))
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  return source
}
