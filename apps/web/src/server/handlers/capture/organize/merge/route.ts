/**
 * /api/capture/organize/merge (spec 17.26, MSC-001; migration 524).
 *
 * POST { ids } -> 201 { ok, mergeKey, noteId, trashedIds, daysLeft }: the picked captures become
 * one note, the originals go to the discarded state and stay recoverable for 30 days.
 * 400 for an unmergeable set (too few, too many, empty), 404 for an unknown id, 409 when one of
 * the picks is already discarded. Preview first through ./preview; undo through ../merges.
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { captureOwnerGuardAll } from '../../owner-guard'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const postSchema = z.object({ ids: z.array(z.number().int().positive()).min(1).max(50) })

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const { ids } = await readJson(req, postSchema)
  const refusal = captureOwnerGuardAll(principal, ids)
  if (refusal !== null) return refusal
  const result = captureOrganizeRepo.mergeCaptures(ids)
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ ok: true, ...result.value }, { status: 201 })
})
