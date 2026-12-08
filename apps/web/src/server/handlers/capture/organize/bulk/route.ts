/**
 * /api/capture/organize/bulk (spec 17.57, PWR-002 and PWR-008).
 *
 * POST { ids, addTags?, removeTags?, course? } -> { ok, changed, unchanged, writes }: add or
 * remove tags and file to a course across the selection in one transaction. `course: null`
 * clears the course; leaving it out keeps each capture's. `writes` is the undo payload for
 * ./undo. 400 when there is nothing to do, a tag is invalid, a capture would exceed the tag cap
 * or the selection is over the bulk cap (PWR-008).
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { captureOwnerGuardAll } from '../../owner-guard'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const postSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(500),
  addTags: z.array(z.string().min(1).max(40)).max(20).optional(),
  removeTags: z.array(z.string().min(1).max(40)).max(20).optional(),
  course: z.string().max(200).nullable().optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const { ids, ...options } = await readJson(req, postSchema)
  const refusal = captureOwnerGuardAll(principal, ids)
  if (refusal !== null) return refusal
  const result = captureOrganizeRepo.bulkTagMove(ids, options)
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ ok: true, ...result.value })
})
