/**
 * /api/capture/organize/merges (spec 17.26, MSC-001 rules 2 and 6; migration 524).
 *
 * GET  -> { merges }: merges still inside their 30-day undo window, newest first, with the days
 *        left on each.
 * POST { mergeKey } -> { ok, restored }: undo one merge. The originals come back as new captures
 *        with their tags, the merged note is removed. 404 for an unknown key, 409 when already
 *        undone, 410 once the window has passed. The merge row stays as the audit either way.
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const postSchema = z.object({ mergeKey: z.string().min(1).max(120) })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.organize' })
  return Response.json({ merges: captureOrganizeRepo.listMerges() })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.organize' })
  const { mergeKey } = await readJson(req, postSchema)
  const result = captureOrganizeRepo.undoMerge(mergeKey)
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ ok: true, restored: result.value.restored })
})
