/**
 * /api/capture/organize/tags/undo (spec 17.26, MSC-004 rule: a tag change is undoable).
 *
 * POST { writes } -> { ok, restored }: the writes a rename, merge or remove returned, played
 * back. Only the tag lists in the payload are written, so an undo can never touch a capture the
 * original change did not.
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const postSchema = z.object({
  writes: z
    .array(z.object({ id: z.number().int().positive(), tags: z.array(z.string().max(40)).max(20) }))
    .min(1)
    .max(10000),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.organize' })
  const { writes } = await readJson(req, postSchema)
  return Response.json({ ok: true, restored: captureOrganizeRepo.restoreTags(writes) })
})
