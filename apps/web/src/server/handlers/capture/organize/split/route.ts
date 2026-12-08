/**
 * /api/capture/organize/split (spec 17.26, MSC-002).
 *
 * POST { id, mode } -> 201 { ok, ids }: one capture becomes several. `mode` is 'paragraph'
 * (blank-line cuts), 'heading' (each markdown heading starts a piece) or 'marker' (a line of
 * three or more `=`). The first piece keeps the original row so links to it survive; the rest
 * inherit source, tags, course and folder. 400 when there is nothing to split or the cut would
 * make too many pieces, 404 for an unknown id, 409 for a discarded capture.
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { captureOwnerGuard } from '../../owner-guard'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const postSchema = z.object({
  id: z.number().int().positive(),
  mode: z.enum(['paragraph', 'heading', 'marker']),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const { id, mode } = await readJson(req, postSchema)
  const refusal = captureOwnerGuard(principal, id)
  if (refusal !== null) return refusal
  const result = captureOrganizeRepo.splitCapture(id, mode)
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ ok: true, ids: result.value.ids }, { status: 201 })
})
