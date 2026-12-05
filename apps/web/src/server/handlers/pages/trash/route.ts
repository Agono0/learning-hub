/**
 * The page trash (spec 04 PGS-004).
 *
 * GET /api/pages/trash?workspaceId=&q=         one entry per deletion, newest first, with the days left
 * GET /api/pages/trash?workspaceId=&pageId=    what a link to that trashed page says (rule 4), 404 if live
 *
 * Read only: restore is `POST /api/pages/[id]/restore`. A caller sees only the deletions whose head
 * page they could read while it was live, so the trash never names a page its reader could not open.
 * Permanent delete, the empty-trash action and the purge are not built (see the spec baseline).
 */
import { z } from 'zod'
import { listStoredPageTrash, storedTrashedPageNotice } from '@learning-hub/db'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope, requirePageAccess } from '../route'

const query = z
  .object({
    workspaceId: z.string().optional(),
    q: z.string().max(4096).optional(),
    pageId: z.string().min(1).max(64).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req)
  const { q, pageId } = readQuery(req, query)
  const canRead = (id: string): boolean => {
    try {
      requirePageAccess(principal, workspaceId, id, 'content.read', 'read')
      return true
    } catch {
      return false
    }
  }
  if (pageId !== undefined) {
    const notice = storedTrashedPageNotice(pageId, workspaceId)
    if (!notice || !canRead(pageId))
      throw new ApiError(404, 'Page is unavailable in this workspace')
    return Response.json({ notice })
  }
  const entries = listStoredPageTrash(workspaceId, Date.now(), q ?? '').filter((e) =>
    canRead(e.rootId),
  )
  return Response.json({ entries })
})
