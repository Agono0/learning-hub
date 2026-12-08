/**
 * /api/bookmarks/[id] (spec 04.02 PGS-051): one bookmark.
 *
 * PATCH  { groupId, beforeId?, afterId? } -> { ok, bookmark }: the drag
 *        reorder (rule 3), one row with a fresh fractional key, within or
 *        across groups.
 * DELETE -> { ok }: tombstones the bookmark (the broken state's remove
 *        action, rule 2) and emits bookmark.changed.
 * PUT    -> { ok, bookmark }: clears the tombstone, so the remove has a door
 *        back; the bookmark returns to its group and its sort key.
 *
 * 404 for a missing, tombstoned or other-workspace bookmark.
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

type IdContext = { params: Promise<{ id: string }> }

const patchSchema = z.object({
  groupId: z.string().max(80).nullable(),
  beforeId: z.string().max(80).optional(),
  afterId: z.string().max(80).optional(),
})

export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { allowMember: true, workspaceId })
  const id = (await ctx.params).id
  const body = await readJson(req, patchSchema)
  const result = bookmarksRepo.moveBookmark({ workspaceId, userId: principal.actorId }, id, body)
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 404 })
  return Response.json({ ok: true, bookmark: result.bookmark })
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { allowMember: true, workspaceId })
  const id = (await ctx.params).id
  const result = bookmarksRepo.removeBookmark({ workspaceId, userId: principal.actorId }, id)
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 404 })
  return Response.json({ ok: true })
})

export const PUT = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { allowMember: true, workspaceId })
  const id = (await ctx.params).id
  const result = bookmarksRepo.restoreBookmark({ workspaceId, userId: principal.actorId }, id)
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 404 })
  return Response.json({ ok: true, bookmark: result.bookmark })
})
