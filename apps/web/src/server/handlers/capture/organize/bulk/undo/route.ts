/**
 * /api/capture/organize/bulk/undo (spec 17.57, PWR-008 rule: a bulk change shows its undo).
 *
 * POST { writes } -> { ok, restored }: the writes a bulk tag-and-move returned, played back.
 * Each write carries its own before state, so the undo restores exactly what the change touched
 * and nothing else.
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const postSchema = z.object({
  writes: z
    .array(
      z.object({
        id: z.number().int().positive(),
        before: z.object({
          tags: z.array(z.string().max(40)).max(20),
          course: z.string().max(200).nullable(),
        }),
      }),
    )
    .min(1)
    .max(10000),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.organize' })
  const { writes } = await readJson(req, postSchema)
  return Response.json({ ok: true, restored: captureOrganizeRepo.undoBulk(writes) })
})
