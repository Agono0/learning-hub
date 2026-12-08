/**
 * /api/collections/[id]/items (spec 05.39 KNW-520 rules 2 to 5): membership
 * and order of one list.
 *
 * POST   { noteId } -> 201 { ok, item }, or 200 { ok, item, existing: true }
 *        when the note is already in the list (rule 5: nothing moves).
 *        400 { code: 'invalid_note' } for a missing or trashed note — nothing
 *        unverifiable is stored — and { code: 'collection_full' } at the 2000
 *        cap (rule 2).
 * PATCH  { noteId, beforeNoteId?, afterNoteId? } -> { ok, item }: the drag
 *        reorder, one row with a fresh fractional position (rule 3).
 * DELETE ?noteId= -> { ok }: removes the note from the list. The note itself
 *        is never touched (rule 6).
 */
import { z } from 'zod'
import * as collectionsRepo from '@learning-hub/db/repos/collections'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

type IdContext = { params: Promise<{ id: string }> }

const postSchema = z.object({ noteId: z.string().min(1).max(80) })
const patchSchema = z.object({
  noteId: z.string().min(1).max(80),
  beforeNoteId: z.string().max(80).optional(),
  afterNoteId: z.string().max(80).optional(),
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const id = (await ctx.params).id
  const body = await readJson(req, postSchema)
  const result = collectionsRepo.addItem(
    { workspaceId, ownerId: principal.actorId },
    id,
    body.noteId,
  )
  if (!result.ok) {
    const status = result.error.code === 'not_found' ? 404 : 400
    return Response.json({ ok: false, error: result.error }, { status })
  }
  return Response.json(
    { ok: true, item: result.item, existing: result.existing === true },
    { status: result.existing ? 200 : 201 },
  )
})

export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const id = (await ctx.params).id
  const body = await readJson(req, patchSchema)
  const result = collectionsRepo.moveItem(
    { workspaceId, ownerId: principal.actorId },
    id,
    body.noteId,
    { beforeNoteId: body.beforeNoteId, afterNoteId: body.afterNoteId },
  )
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 404 })
  return Response.json({ ok: true, item: result.item })
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const id = (await ctx.params).id
  const noteId = new URL(req.url).searchParams.get('noteId')
  if (!noteId) {
    return Response.json({ ok: false, error: { code: 'invalid_note' } }, { status: 400 })
  }
  const result = collectionsRepo.removeItem({ workspaceId, ownerId: principal.actorId }, id, noteId)
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 404 })
  return Response.json({ ok: true })
})
