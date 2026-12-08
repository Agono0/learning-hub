/**
 * POST /api/capture/remove-tag { captureId, tag } (RLS-003 rule 4): remove a tag from one capture.
 * An auto tag removed here stays removed for that capture: no pattern adds it back. A manual tag
 * is just removed. 404 for an unknown capture.
 */
import { z } from 'zod'
import * as captureAutoTagsRepo from '@learning-hub/db/repos/capture-auto-tags'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { captureOwnerGuard } from '../owner-guard'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const schema = z.object({ captureId: z.number().int().positive(), tag: z.string().min(1).max(200) })

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const body = await readJson(req, schema)
  const refusal = captureOwnerGuard(principal, body.captureId, { error: 'not-found', code: 'not-found' })
  if (refusal !== null) return refusal
  if (!captureAutoTagsRepo.removeTagFromCapture(body.captureId, body.tag)) {
    return Response.json({ error: 'not-found', code: 'not-found' }, { status: 404 })
  }
  return Response.json({ ok: true })
})
