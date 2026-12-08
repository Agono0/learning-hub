/**
 * /api/bookmarks/groups (spec 04.02 PGS-051): named bookmark groups.
 *
 * POST { name } -> 201 { ok, group }. Group names are unique per user
 * (rule 5): a repeat is 400 { code: 'group_exists' }. Emits bookmark.changed.
 */
import { z } from 'zod'
import * as bookmarksRepo from '@learning-hub/db/repos/bookmarks'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const postSchema = z.object({ name: z.string().min(1).max(200) })

export const POST = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { allowMember: true, workspaceId })
  const body = await readJson(req, postSchema)
  const result = bookmarksRepo.createGroup({ workspaceId, userId: principal.actorId }, body.name)
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 400 })
  return Response.json({ ok: true, group: result.group }, { status: 201 })
})
