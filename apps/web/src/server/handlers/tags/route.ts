/**
 * /api/tags (spec 04.02 PGS-050, migration 196): the tag registry.
 *
 * GET    -> { tags: TagRecord[] } live tags in name order, or
 *           { tree } when ?tree=1 (roots with children nested, rule 3), with
 *           ?counts=1 adding live-usage counts that never load rows (rule 6).
 * POST   { name, color?, description?, parentId? } -> 201 { ok, tag }, or
 *        200 { ok, tag, existing: true } when the normalized name already
 *        exists (rule 1: a second attempt opens the existing tag). 400 with
 *        { code: 'empty_name' | 'parent_missing' | 'contrast' } — the contrast
 *        refusal carries the measured ratio and the theme it failed (rule 7).
 *
 * Validation and every rule live in the repository; the route only translates
 * results into HTTP. No caller-supplied identity is read or trusted: the app
 * is local-first and the workspace requirePrincipal contract slots into
 * withRoute once when the security lane lands it.
 */
import { z } from 'zod'
import * as tagsRepo from '@learning-hub/db/repos/tags'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const postSchema = z.object({
  name: z.string().min(1).max(200),
  color: z.string().max(20).optional(),
  description: z.string().max(500).optional(),
  parentId: z.string().max(80).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  if (url.searchParams.get('tree') === '1') return Response.json({ tree: tagsRepo.tagTree() })
  return Response.json({
    tags: tagsRepo.listTags({ withCounts: url.searchParams.get('counts') === '1' }),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, postSchema)
  const result = tagsRepo.createTag(body)
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 400 })
  return Response.json(
    { ok: true, tag: result.tag, existing: result.existing === true },
    { status: result.existing ? 200 : 201 },
  )
})
