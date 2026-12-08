/**
 * /api/capture/organize/archive (spec 17.53, RNW-003 rule 4, and spec 17.26, MSC-005).
 *
 * GET  -> { archived }: every archived capture, newest first. This is the recovery list; search
 *        and undo still find these.
 * POST { ids } -> { ok, restored }: bring the listed captures back to the inbox.
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { captureOwnerGuardAll } from '../../owner-guard'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const postSchema = z.object({ ids: z.array(z.number().int().positive()).min(1).max(1000) })

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  return Response.json({ archived: captureOrganizeRepo.listArchived(principal) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const { ids } = await readJson(req, postSchema)
  const refusal = captureOwnerGuardAll(principal, ids)
  if (refusal !== null) return refusal
  return Response.json({ ok: true, restored: captureOrganizeRepo.restoreArchived(ids) })
})
