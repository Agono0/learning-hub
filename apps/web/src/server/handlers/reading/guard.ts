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
import { getSource, LOCAL_WORKSPACE_ID, sourceWorkspaceOf, type SourceRow } from '@learning-hub/db'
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

/** The row the id names, or the same 404 a missing row gets. */
export function sourceFor(principal: ActingPrincipal, sourceId: number): SourceRow {
  // Door then scope, in that order: the row's workspace is what the door decides on, and it is the
  // workspace the content read below is scoped to. `sourceWorkspaceOf` reads the id's workspace and
  // never its content, which is what lets `getSource` keep the workspace as a required argument.
  const workspaceId = sourceWorkspaceOf(sourceId)
  if (workspaceId === null) throw notFound()
  if (!mayActIn(principal, workspaceId)) throw notFound()
  const source = getSource(sourceId, { workspaceId })
  if (!source) throw notFound()
  return source
}
