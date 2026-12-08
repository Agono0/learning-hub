/**
 * /api/capture/organize/merge/preview (spec 17.26, MSC-001 rule 3: "merge asks first").
 *
 * POST { ids } -> { title, body, tags, sources }: exactly what the merge would write, while
 * writing nothing itself. Same 400/404/409 refusals as the merge route, so a preview that passes
 * is a merge that will pass.
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { captureOwnerGuardAll } from '../../../owner-guard'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const postSchema = z.object({ ids: z.array(z.number().int().positive()).min(1).max(50) })

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const { ids } = await readJson(req, postSchema)
  const refusal = captureOwnerGuardAll(principal, ids)
  if (refusal !== null) return refusal
  const result = captureOrganizeRepo.previewMerge(ids)
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json(result.value)
})
