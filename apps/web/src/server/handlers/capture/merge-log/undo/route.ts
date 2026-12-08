/**
 * /api/capture/merge-log/undo (spec 17.8 CRL-004 rule 5).
 *
 * POST { itemId } -> undo the newest automatic merge on that capture.
 *
 * Two devices capturing the same page inside ten minutes make one item; this is how the person gets
 * the second one back. `undoMerge` in `@learning-hub/core/capture/merge` decides the 24 hour window,
 * the restored capture comes back as its own inbox item with the body, URL, tags and capture time it
 * arrived with, and the merge log entry stays as the audit. 404 when nothing was merged into that
 * item, 410 once the window has passed, 409 when the log entry has nothing left to restore.
 */
import { z } from 'zod'
import * as captureIntakeRepo from '@learning-hub/db/repos/capture-intake'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { captureOwnerGuard } from '../../owner-guard'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const schema = z.object({ itemId: z.number().int().positive() })

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const { itemId } = await readJson(req, schema)
  const refusal = captureOwnerGuard(principal, itemId)
  if (refusal !== null) return refusal
  const result = captureIntakeRepo.undoAutoMerge({ itemId })
  if (!result.ok)
    return Response.json({ ok: false, error: result.error }, { status: result.status })
  return Response.json({ ok: true, restoredItemId: result.restoredItemId, mergeId: result.mergeId })
})
