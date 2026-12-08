/**
 * /api/selections/:id — rename, re-point or delete a saved selection (spec 10.111 FDK-001.6).
 *
 * Renaming and editing are ordinary acts with no ceremony, and the description travels with every
 * answer because it is generated from the stored query at read time (FDK-002.2).
 *
 * Access: requirePrincipal is the first call in every verb.
 */
import { z } from 'zod'
import { describeSelection } from '@learning-hub/core/study-session/saved-selection'
import { deleteSavedSelection, updateSavedSelection } from '@learning-hub/db/repos/saved-selections'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit'],
} as const

const patchSchema = z
  .object({
    name: z.string().min(1).max(60).optional(),
    query: z.record(z.string(), z.string()).optional(),
  })
  .strict()

function idFrom(req: Request): number {
  const id = Number(new URL(req.url).pathname.split('/').filter(Boolean).slice(-1)[0])
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'bad selection id')
  return id
}

export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const id = idFrom(req)
  const body = await readJson(req, patchSchema)
  const updated = updateSavedSelection(id, body)
  if (!updated) throw new ApiError(404, 'selection not found')
  return Response.json({
    ok: true,
    selection: { ...updated, description: describeSelection(updated.query) },
  })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = idFrom(req)
  if (!deleteSavedSelection(id)) throw new ApiError(404, 'selection not found')
  return Response.json({ ok: true })
})
