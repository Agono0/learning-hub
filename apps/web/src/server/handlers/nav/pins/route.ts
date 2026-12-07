/**
 * /api/nav/pins?workspaceId= (spec 04 PGS-089, PGS-270; migration 284). Favorites are personal: the
 * actor comes from the verified principal, never from the request body.
 *
 * GET    -> { pins: [{ pageId, position, createdAt }] }
 * POST   { pageId } -> { ok, pins }       400 { code } when the page is not live or the limit is hit
 * PATCH  { pageId, index } -> { ok, pins } 404 when the page is not pinned
 * DELETE { pageId } -> { ok, pins }
 */
import { z } from 'zod'
import * as navPinsRepo from '@learning-hub/db/repos/nav-pins'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

// A workspace id is what `newId()` in `packages/db/src/repos/workspace-admin.ts` mints:
// `crypto.randomUUID()` without its dashes, 32 lowercase hex characters. The ULID shape this used
// to demand is what blocks and tokens look like, and nothing in the app mints a workspace that way,
// so every workspace created through `POST /api/workspaces` was refused here with 400.
const ID = /^[0-9a-f]{32}$/
const scope = (req: Request): string => {
  const id = new URL(req.url).searchParams.get('workspaceId')
  if (!id || !ID.test(id)) throw new ApiError(400, 'A valid workspaceId is required')
  return id
}
const idBody = z.object({ pageId: z.string().regex(ID) })
const moveBody = idBody.extend({ index: z.number().int().min(0).max(1000) })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = scope(req)
  const p = requirePrincipal(req, { capability: 'content.read', workspaceId })
  return Response.json({ pins: navPinsRepo.listPins(workspaceId, p.actorId) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = scope(req)
  const p = requirePrincipal(req, { capability: 'content.read', workspaceId })
  const { pageId } = await readJson(req, idBody)
  const r = navPinsRepo.pinPage(workspaceId, p.actorId, pageId)
  if (!r.ok) return Response.json({ error: r.error, code: r.error }, { status: 400 })
  return Response.json({ ok: true, pins: r.pins })
})

export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = scope(req)
  const p = requirePrincipal(req, { capability: 'content.read', workspaceId })
  const { pageId, index } = await readJson(req, moveBody)
  const r = navPinsRepo.reorderPin(workspaceId, p.actorId, pageId, index)
  if (!r.ok) return Response.json({ error: r.error, code: r.error }, { status: 404 })
  return Response.json({ ok: true, pins: r.pins })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = scope(req)
  const p = requirePrincipal(req, { capability: 'content.read', workspaceId })
  const { pageId } = await readJson(req, idBody)
  return Response.json({ ok: true, pins: navPinsRepo.unpinPage(workspaceId, p.actorId, pageId) })
})
