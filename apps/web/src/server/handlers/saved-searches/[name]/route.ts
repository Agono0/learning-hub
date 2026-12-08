/**
 * /api/saved-searches/[name] (spec 17.22, QRY-001; migration 229).
 *
 * PATCH  { name?, query? } -> { ok, search }: rename a saved search or update its stored query,
 *        identified by its current name (any case). 404 for an unknown name; 400 with { error,
 *        code } when the core rules refuse the change (empty/too-long/duplicate).
 * DELETE -> { ok: true } whether or not the name existed: the result of a delete is the same list
 *        either way, and deleting a saved search never touches a capture (rule 5).
 *
 * The name travels URL-encoded in the path. The same authorization note as the collection route
 * applies: `requirePrincipal` slots into `withRoute` when the security lane lands it; no
 * caller-supplied identity is read here.
 */
import { z } from 'zod'
import * as savedSearchesRepo from '@learning-hub/db/repos/saved-searches'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit'],
} as const

type Ctx = { params: Promise<{ name: string }> }

const patchSchema = z
  .object({
    name: z.string().max(200).optional(),
    query: z.string().max(400).optional(),
  })
  .refine((b) => b.name !== undefined || b.query !== undefined, {
    message: 'nothing to update',
  })

export const PATCH = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const current = decodeURIComponent((await ctx.params).name)
  const body = await readJson(req, patchSchema)
  const result = savedSearchesRepo.updateSavedSearch(current, body)
  if (!result.ok) {
    const status = result.error === 'not-found' ? 404 : 400
    return Response.json({ error: result.error, code: result.error }, { status })
  }
  return Response.json({ ok: true, search: result.search })
})

export const DELETE = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const current = decodeURIComponent((await ctx.params).name)
  savedSearchesRepo.removeSavedSearch(current)
  return Response.json({ ok: true })
})
