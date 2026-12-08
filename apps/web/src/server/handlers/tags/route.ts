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
 * results into HTTP. The registry is install-wide - `tags` carries no workspace column - so a key,
 * which is pinned to one workspace, has no seat to answer for here: every method asks
 * `requireSessionOnly` and a key answers 403 `session_required` whatever it was minted for.
 */
import { z } from 'zod'
import * as tagsRepo from '@learning-hub/db/repos/tags'
import { readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/** Why a key is refused here, in the caller's words. The code is always `session_required`. */
const INSTALL_WIDE =
  'The tag registry belongs to this install, not to a workspace. Use a signed-in session.'

const postSchema = z.object({
  name: z.string().min(1).max(200),
  color: z.string().max(20).optional(),
  description: z.string().max(500).optional(),
  parentId: z.string().max(80).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requireSessionOnly(req, { capability: 'content.read', message: INSTALL_WIDE })
  const url = new URL(req.url)
  if (url.searchParams.get('tree') === '1') return Response.json({ tree: tagsRepo.tagTree() })
  return Response.json({
    tags: tagsRepo.listTags({ withCounts: url.searchParams.get('counts') === '1' }),
  })
})

export const POST = withRoute(async (req: Request) => {
  requireSessionOnly(req, { capability: 'content.edit', message: INSTALL_WIDE })
  const body = await readJson(req, postSchema)
  const result = tagsRepo.createTag(body)
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 400 })
  return Response.json(
    { ok: true, tag: result.tag, existing: result.existing === true },
    { status: result.existing ? 200 : 201 },
  )
})
