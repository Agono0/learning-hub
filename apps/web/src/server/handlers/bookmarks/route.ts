/**
 * /api/bookmarks (spec 04.02 PGS-051, migration 197): the sidebar bookmarks.
 *
 * GET  ?workspaceId -> { groups, ungrouped } in fractional-key order, each
 *      bookmark carrying a live `broken` flag (rules 2 and 6: a trashed page
 *      reads broken and revives on restore, because the check is the
 *      canonical listStoredPages read).
 * POST { kind, target, title?, groupId? } -> 201 { ok, bookmark }, or 200
 *      { ok, bookmark, existing: true } for a ref already saved. 400 with
 *      { code: 'unknown_kind' } for kinds this build cannot verify (block,
 *      graph-view; the tag kind is a live registry id) — nothing unverifiable is ever
 *      stored — and { code: 'invalid_target' } for a missing or trashed page
 *      or a non-http(s) URL.
 *
 * The workspace is the server-validated `?workspaceId` (the same ULID scope
 * the page routes take); the user is the local actor, never client-supplied.
 */
import { z } from 'zod'
import { bookmarksRepo } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { pageScope } from '../pages/route'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

const LOCAL_ACTOR_ID = 'local'

const postSchema = z.object({
  kind: z.string().min(1).max(20),
  target: z.string().min(1).max(2000),
  title: z.string().max(500).optional(),
  groupId: z.string().max(80).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const workspaceId = pageScope(req)
  requireWorkspaceMember(principal, workspaceId)
  return Response.json(bookmarksRepo.listBookmarks({ workspaceId, userId: LOCAL_ACTOR_ID }))
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const workspaceId = pageScope(req)
  requireWorkspaceMember(principal, workspaceId)
  const body = await readJson(req, postSchema)
  const result = bookmarksRepo.addBookmark({ workspaceId, userId: LOCAL_ACTOR_ID }, body)
  if (!result.ok) {
    const status = result.error.code === 'not_found' ? 404 : 400
    return Response.json({ ok: false, error: result.error }, { status })
  }
  return Response.json(
    { ok: true, bookmark: result.bookmark, existing: result.existing === true },
    { status: result.existing ? 200 : 201 },
  )
})
