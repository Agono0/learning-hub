/**
 * Marking a page seen (spec 09 COL-1150 rule 1). POST records that the member has looked at the page
 * now, which clears every marker they had. The position is the member's own: nothing here writes
 * anyone else's state.
 */
import { markPageSeen } from '@learning-hub/db/repos/page-unread'
import { z } from 'zod'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, routeId, scopedPage, type IdContext } from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const querySchema = z.object({ workspaceId: z.string().optional() }).strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.read')
  readQuery(req, querySchema)
  return pageAction(() => {
    const detail = scopedPage(pageId, workspaceId)
    const state = markPageSeen({ pageId: detail.page.id, principalId: principal.actorId })
    return Response.json({ ok: true, seen: state })
  })
})
