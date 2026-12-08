/**
 * /api/bookmarks/groups/[id] (spec 04.02 PGS-051): one group.
 *
 * DELETE -> { ok }: rule 5's keep-or-delete. Default (and ?keep=1) hoists
 * the group's bookmarks to the top level; ?keep=0 tombstones them with the
 * group. The group itself is always a tombstone so sync carries the delete.
 */
import * as bookmarksRepo from '@learning-hub/db/repos/bookmarks'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

type IdContext = { params: Promise<{ id: string }> }

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { allowMember: true, workspaceId })
  const id = (await ctx.params).id
  const keep = new URL(req.url).searchParams.get('keep') !== '0'
  const result = bookmarksRepo.deleteGroup({ workspaceId, userId: principal.actorId }, id, { keep })
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 404 })
  return Response.json({ ok: true })
})
