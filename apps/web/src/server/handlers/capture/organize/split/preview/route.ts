/**
 * /api/capture/organize/split/preview (spec 17.26, MSC-002).
 *
 * POST { id, mode } -> { parts }: where the split would cut, each piece with its text and first
 * line, while writing nothing. Same 400/404 refusals as the split route.
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { captureOwnerGuard } from '../../../owner-guard'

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
  const result = captureOrganizeRepo.previewSplit(id, mode)
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json(result.value)
})
