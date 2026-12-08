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
 * - `canReadNow` is the opener's own role on that page, read the way every page route reads it
 *   (`requirePageAccess`: grants, then deny rows, then the seat). It used to be `true` once the page
 *   resolved in the workspace, which was the same answer while only the install owner could reach
 *   this route; a member holding a seat but denied the page would have been told the page exists and
 *   sent to it (#5722).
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
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { requirePageAccess } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

type Caller = ReturnType<typeof requirePrincipal>

/**
 * The workspace the link names: that it exists, and the caller's seat in it.
 *
 * A session is not pinned, so the seat is the check; a key or a pinned session is held to the
 * workspace it was made for by the same call every other route uses, so the refusal reads the same
 * here. The refusal is 403, not 404: the workspace id came from the caller's own search box, so it
 * is not a secret.
 */
function scopedWorkspace(req: Request, workspaceId: string): Caller {
  const principal = requirePrincipal(req, {
    allowMember: true,
    capability: 'content.read',
    workspaceId,
  })
  const workspace = listPageWorkspaces().find(
    (row) => row.id === workspaceId && row.deletedAt === null,
  )
  if (!workspace) throw new ApiError(404, 'Workspace not found')
  requireWorkspaceMember(principal, workspaceId)
  return principal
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

/**
 * Whether the opener may read the page now, by the same rule a page route uses.
 *
 * `requirePageAccess` answers by throwing, and this route needs the answer as evidence rather than
 * as a refusal: a link to a page the opener cannot read is `gone`, which is also the answer for a
 * page that never existed. Anything that is not a refusal is a real fault and is re-thrown.
 */
function canReadNow(principal: Caller, workspaceId: string, pageId: string): boolean {
  try {
    requirePageAccess(principal, workspaceId, pageId, 'content.read', 'read')
    return true
  } catch (error) {
    if (error instanceof ApiError) return false
    throw error
  }
}

export const GET = withRoute(async (req: Request) => {
  // Refuse an anonymous caller for its identity before its parameters are judged.
  requirePrincipal(req, { allowMember: true })
  const url = new URL(req.url)
  const workspaceId = (url.searchParams.get('workspaceId') ?? '').trim()
  if (!workspaceId) throw new ApiError(400, 'A workspace is required')
  const principal = scopedWorkspace(req, workspaceId)

  const link = parseResultLink(url.searchParams)
  if (!link) throw new ApiError(400, 'A result link needs a query, a kind and an id')

  const exists = pageExists(link.pageId, workspaceId)
  const readable = exists && canReadNow(principal, workspaceId, link.pageId)
  // Only read the blocks of a page the opener may read: a block id is not evidence of anything to
  // someone who cannot open the page it lives on.
  const blockExists =
    readable && link.blockId !== null
      ? readPageBlocks(link.pageId).some((block) => block.id === link.blockId)
      : false

  const outcome = resolveResultLink(link, {
    pageExists: exists,
    blockExists,
    canReadNow: readable,
    previouslyRead: false,
    workspaceAllowsRequest: false,
  })

  // `title` stays null until an access history exists: the only state that may name one is
  // `revoked`, and a revoked reader cannot read the page to fetch its title. It arrives with the
  // ACL read (COL-121), not from here guessing.
  return Response.json({ ok: true, title: null, ...outcome })
})
