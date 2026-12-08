/**
 * /api/ink/presets (spec 18/01 INK-002; migration 386).
 *
 * GET    -> { presets, stored }: the caller's presets in order. `stored` is false while the caller has none,
 *        and the list is then the built-in defaults, so a fresh install still has a pen to pick.
 * PUT    { preset } -> { ok, created }: create or update one preset by id. 400 when the core refuses it,
 *        409 past the 24-preset limit.
 * DELETE { id } -> { ok }: remove one preset (404 when the caller has none with that id).
 *
 * Owner-only (requirePrincipal first). Presets belong to the verified actor, never to a caller-supplied id.
 */
import { z } from 'zod'
import * as inkRepo from '@learning-hub/db/repos/ink'
import { resolvePresets, validatePreset } from '@learning-hub/core/ink/presets'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['ink.read', 'ink.write'],
} as const

const noStore = { 'cache-control': 'no-store' }
const putSchema = z.object({ preset: z.unknown() })
const deleteSchema = z.object({ id: z.string().min(1).max(64) })

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'ink.read' })
  const stored = inkRepo.listPresets(principal.actorId)
  return Response.json(
    { presets: resolvePresets(stored), stored: stored.length > 0 },
    { headers: noStore },
  )
})

export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'ink.write' })
  const body = await readJson(req, putSchema)
  const checked = validatePreset(body.preset)
  if (!checked.ok)
    return Response.json({ error: checked.error, code: checked.error }, { status: 400 })
  const saved = inkRepo.savePreset(principal.actorId, checked.preset)
  if (!saved.ok) return Response.json({ error: saved.error, code: saved.error }, { status: 409 })
  return Response.json(
    { ok: true, created: saved.created },
    { status: saved.created ? 201 : 200, headers: noStore },
  )
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'ink.write' })
  const body = await readJson(req, deleteSchema)
  if (!inkRepo.deletePreset(principal.actorId, body.id))
    return Response.json({ error: 'not-found', code: 'not-found' }, { status: 404 })
  return Response.json({ ok: true }, { headers: noStore })
})
