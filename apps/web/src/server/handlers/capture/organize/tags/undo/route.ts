/**
 * /api/capture/organize/tags/undo (spec 17.26, MSC-004 rule: a tag change is undoable).
 *
 * POST { writes } -> { ok, restored }: the writes a rename, merge or remove returned, played
 * back. Only the tag lists in the payload are written, so an undo can never touch a capture the
 * original change did not.
 *
 * That last sentence was about which columns an undo writes, not about whose rows: the ids come from
 * the client's write log, so nothing here checked them against the caller. They are checked now, all
 * of them before the first write, and one id out of scope refuses the whole request (#7724).
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { captureOwnerGuardAll } from '../../../owner-guard'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const postSchema = z.object({
  writes: z
    .array(z.object({ id: z.number().int().positive(), tags: z.array(z.string().max(40)).max(20) }))
    .min(1)
    .max(10000),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const { writes } = await readJson(req, postSchema)
  const refusal = captureOwnerGuardAll(
    principal,
    writes.map((w) => w.id),
  )
  if (refusal !== null) return refusal
  return Response.json({ ok: true, restored: captureOrganizeRepo.restoreTags(writes) })
})
