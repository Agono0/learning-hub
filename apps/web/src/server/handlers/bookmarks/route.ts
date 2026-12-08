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
import * as bookmarksRepo from '@learning-hub/db/repos/bookmarks'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const postSchema = z.object({
  kind: z.string().min(1).max(20),
  target: z.string().min(1).max(2000),
  title: z.string().max(500).optional(),
  groupId: z.string().max(80).optional(),
})

// LH-AUTH: bookmarks are per-user data, so the workspace seat is the gate and the caller's actor
// id is the scope. The route used to refuse every member session with 403 not_owner before the
// repo, which already filters by userId, was ever reached.
export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { allowMember: true, workspaceId })
  return Response.json(bookmarksRepo.listBookmarks({ workspaceId, userId: principal.actorId }))
})

export const POST = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { allowMember: true, workspaceId })
  const body = await readJson(req, postSchema)
  const result = bookmarksRepo.addBookmark({ workspaceId, userId: principal.actorId }, body)
  if (!result.ok) {
    const status = result.error.code === 'not_found' ? 404 : 400
    return Response.json({ ok: false, error: result.error }, { status })
  }
  return Response.json(
    { ok: true, bookmark: result.bookmark, existing: result.existing === true },
    { status: result.existing ? 200 : 201 },
  )
})
