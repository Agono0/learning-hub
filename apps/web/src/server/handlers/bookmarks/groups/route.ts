/**
 * /api/bookmarks/groups (spec 04.02 PGS-051): named bookmark groups.
 *
 * POST { name } -> 201 { ok, group }. Group names are unique per user
 * (rule 5): a repeat is 400 { code: 'group_exists' }. Emits bookmark.changed.
 */
import { z } from 'zod'
import { bookmarksRepo } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/route'

const LOCAL_ACTOR_ID = 'local'

const postSchema = z.object({ name: z.string().min(1).max(200) })

export const POST = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req)
  requirePrincipal(req, { workspaceId })
  const body = await readJson(req, postSchema)
  const result = bookmarksRepo.createGroup({ workspaceId, userId: LOCAL_ACTOR_ID }, body.name)
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 400 })
  return Response.json({ ok: true, group: result.group }, { status: 201 })
})
