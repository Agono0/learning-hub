/**
 * /api/search/result-link — what a shared search result link should do (spec 09 COL-125).
 *
 * GET ?workspaceId=…&q=…&kind=page|block&id=…
 *   -> { ok, state, messageKey, openPath, showTitle, requestAccess, prefilledQuery }
 *
 * A shared link stores the query and the object id, never a result row, so opening it re-checks
 * access against the opener's own permissions and the answer depends on what they may read now.
 * The rules live in `@learning-hub/core/search/result-link`; this handler supplies the evidence.
 *
 * Evidence today, and what each gap costs:
 * - `pageExists` / `blockExists` come from the stored page and its blocks, scoped to the workspace
 *   the caller named, so a page in another workspace is indistinguishable from a deleted one
 *   (rule 5) and a link cannot be used to probe for a page.
 * - `canReadNow` is true once the page resolves in that workspace; a page outside it never resolves.
 * - `previouslyRead` is false until an access history exists. The shared-page ACL and the record of
 *   who read what land with COL-120/COL-121, so until then no link names a title. That is the safe
 *   side of rule 4: the permission message appears, without the title.
 * - `workspaceAllowsRequest` is false until invite links (COL-034) are wired, so the permission
 *   message carries no request action yet rather than a button that goes nowhere.
 */
import { readPageBlocks } from '@learning-hub/db/repos/blocks'
import { getStoredPage } from '@learning-hub/db/repos/pages'
import { listPageWorkspaces } from '@learning-hub/db/repos/workspaces'
import { parseResultLink, resolveResultLink } from '@learning-hub/core/search/result-link'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/** The workspace, read inside the principal's scope so another workspace answers 404. */
function scopedWorkspace(req: Request, workspaceId: string) {
  requirePrincipal(req, { workspaceId })
  const workspace = listPageWorkspaces().find(
    (row) => row.id === workspaceId && row.deletedAt === null,
  )
  if (!workspace) throw new ApiError(404, 'Workspace not found')
  return workspace
}

/** A page the caller cannot see (deleted, or in another workspace) is "gone", never an error page. */
function pageExists(pageId: string, workspaceId: string): boolean {
  try {
    getStoredPage(pageId, workspaceId)
    return true
  } catch (err) {
    if ((err as { code?: string }).code === 'not_found') return false
    throw err
  }
}

export const GET = withRoute(async (req: Request) => {
  // Refuse an anonymous caller for its identity before its parameters are judged.
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const workspaceId = (url.searchParams.get('workspaceId') ?? '').trim()
  if (!workspaceId) throw new ApiError(400, 'A workspace is required')
  scopedWorkspace(req, workspaceId)

  const link = parseResultLink(url.searchParams)
  if (!link) throw new ApiError(400, 'A result link needs a query, a kind and an id')

  const exists = pageExists(link.pageId, workspaceId)
  const blockExists =
    exists && link.blockId !== null
      ? readPageBlocks(link.pageId).some((block) => block.id === link.blockId)
      : false

  const outcome = resolveResultLink(link, {
    pageExists: exists,
    blockExists,
    canReadNow: true,
    previouslyRead: false,
    workspaceAllowsRequest: false,
  })

  // `title` stays null until an access history exists: the only state that may name one is
  // `revoked`, and a revoked reader cannot read the page to fetch its title. It arrives with the
  // ACL read (COL-121), not from here guessing.
  return Response.json({ ok: true, title: null, ...outcome })
})
