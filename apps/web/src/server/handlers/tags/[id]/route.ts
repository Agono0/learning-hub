/**
 * /api/tags/[id] (spec 04.02 PGS-050): one registry entry.
 *
 * GET    -> { tag, view } where view is the paginated filtered usage list
 *           (?limit, ?offset; the total is a COUNT, never a row load, rule 6).
 *           404 when the tag is missing or tombstoned.
 * PATCH  { rename_to } or { merge_into } -> { ok, tag }. Rename and merge are
 *           tombstone-plus-relink in one transaction (rule 2); 404 on a
 *           missing tag, 400 on an empty name. Emits tag.renamed / tag.merged.
 * DELETE -> { ok } and emits tag.deleted. A parent with live children refuses
 *           with 409 { code: 'has_children', children } until ?force=1, which
 *           rehomes the children to the deleted tag's own parent (rule 3).
 *
 * No caller-supplied identity is read or trusted; the workspace principal
 * contract slots into withRoute once with the security lane.
 */
import { z } from 'zod'
import * as tagsRepo from '@learning-hub/db/repos/tags'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

type IdContext = { params: Promise<{ id: string }> }

const patchSchema = z
  .object({
    rename_to: z.string().min(1).max(200).optional(),
    merge_into: z.string().min(1).max(80).optional(),
  })
  .refine((body) => (body.rename_to ? !body.merge_into : Boolean(body.merge_into)), {
    message: 'exactly one of rename_to or merge_into',
  })

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.read' })
  const id = (await ctx.params).id
  const tag = tagsRepo.getTag(id)
  if (!tag) return Response.json({ ok: false, error: { code: 'not_found' } }, { status: 404 })
  const url = new URL(req.url)
  const limit = Math.min(Number(url.searchParams.get('limit') ?? 50) || 50, 200)
  const offset = Number(url.searchParams.get('offset') ?? 0) || 0
  const view = tagsRepo.getTagView(id, { limit, offset })
  return Response.json({ tag, view })
})

export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const id = (await ctx.params).id
  const body = await readJson(req, patchSchema)
  const result = body.rename_to
    ? tagsRepo.renameTag(id, body.rename_to)
    : tagsRepo.mergeTags(id, body.merge_into as string)
  if (!result.ok) {
    const status = result.error.code === 'not_found' ? 404 : 400
    return Response.json({ ok: false, error: result.error }, { status })
  }
  return Response.json({ ok: true, tag: result.tag, existing: result.existing === true })
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = (await ctx.params).id
  const force = new URL(req.url).searchParams.get('force') === '1'
  const result = tagsRepo.deleteTag(id, { force })
  if (!result.ok) {
    const status =
      result.error.code === 'not_found' ? 404 : result.error.code === 'has_children' ? 409 : 400
    return Response.json({ ok: false, error: result.error }, { status })
  }
  return Response.json({ ok: true })
})
