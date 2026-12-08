/**
 * /api/capture/sources/[id]/restore (spec 17.29, REF-001): undo a source deletion.
 *
 * POST -> { ok: true }: clears the tombstone DELETE wrote, so the library reads as it did before.
 * The captures that were attached are still attached, because the delete never touched them.
 * 404 for an id with no tombstone, so a second Undo says so rather than reporting a restore that
 * did not happen.
 */
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.rules' } as const

type Ctx = { params: Promise<{ id: string }> }

export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'capture.rules' })
  const id = Number((await ctx.params).id)
  if (!Number.isInteger(id) || id <= 0)
    return Response.json({ error: 'Invalid id' }, { status: 400 })
  if (!captureOrganizeRepo.restoreSource(id)) {
    return Response.json({ error: 'No deleted source with that id.' }, { status: 404 })
  }
  return Response.json({ ok: true })
})
