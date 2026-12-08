/**
 * Unread markers on a page (spec 09 COL-1150 to COL-1155). GET answers what the member has not seen:
 * the block ids another member changed since they last looked, a count for a list row, whether the
 * change is large enough for a banner instead of markers, and the block a jump should land on.
 *
 * Seen state is private: the route only ever reads the caller's own position, never another
 * member's, and a young member gets a count with no markers.
 */
import { getPageTree } from '@learning-hub/db/repos/blocks'
import { unreadForPage } from '@learning-hub/db/repos/page-unread'
import { z } from 'zod'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { forYoungMember, nextUnreadBlockId } from '@learning-hub/core/pages/unread'
import { pageAction, pageScope, routeId, scopedPage, type IdContext } from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    /** True for a young member, whose page shows a count and no per-block markers. */
    young: z.enum(['0', '1']).optional(),
    /** The block the member is looking at now, so a jump goes forward from there. */
    fromBlockId: z.string().min(1).max(64).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.read')
  const query = readQuery(req, querySchema)
  return pageAction(() => {
    const detail = scopedPage(pageId, workspaceId)
    const unread = unreadForPage({ pageId: detail.page.id, principalId: principal.actorId })
    const view = query.young === '1' ? forYoungMember(unread) : unread
    const blocks = getPageTree(detail.page.id)
    const fromIndex = query.fromBlockId
      ? blocks.findIndex((block) => block.id === query.fromBlockId)
      : -1
    return Response.json({
      ...view,
      nextBlockId: nextUnreadBlockId(view, blocks, fromIndex),
    })
  })
})
