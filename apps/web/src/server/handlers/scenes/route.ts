/**
 * Scenes are content, and these routes now say so to the principal (#3130, #2775).
 *
 * The gate here was `requirePrincipal(req)` with no capability, so any owner-issued key could read,
 * save and delete a scene document whatever its scopes were: a scope narrows a key's capabilities,
 * and a route that asks for none is reachable by all of them. Each method now names the capability
 * its write needs (`content.read`, `content.create`, `content.delete`), and the sibling routes in
 * this family name theirs the same way.
 *
 * What is deliberately NOT here is a row predicate. `scenes`, `cards`, `decks` and `userSettings`
 * carry no workspace column, so there is no predicate a principal could supply; adding one needs the
 * workspace column #2421 describes. Until then the owner-only gate in `requirePrincipal` (a member
 * session is refused before the capability check) is what keeps rows apart, and the capability is
 * what keeps a key from reaching a row its scopes do not cover.
 */
import { z } from 'zod'
import {
  deleteScene,
  ensureBuiltinScenes,
  listHiddenSceneIds,
  listScenes,
  saveScene,
} from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/** GET /api/scenes — installed scenes (not deleted), oldest first. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  ensureBuiltinScenes()
  const rows = listScenes()
  // Which of them the list leaves out (AMB-14102 rule 1): the client needs the
  // ids to filter and to count, and one field keeps both from drifting.
  return Response.json({ scenes: rows, hidden: listHiddenSceneIds() })
})

/**
 * POST /api/scenes — validate and save a scene document. The body IS the
 * scene document (core `Scene` schema v1); validation errors come back as a
 * list so import/share flows can show them (AMB-010 acceptance).
 */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.create' })
  const body = await readJson(req, z.unknown())
  const result = saveScene(body)
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 })
  return Response.json({ scene: result.scene }, { status: 201 })
})

/** DELETE /api/scenes?id=... — soft-delete; built-ins refuse with 409. */
export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = new URL(req.url).searchParams.get('id') ?? ''
  if (!id) return Response.json({ error: 'id query param required' }, { status: 400 })
  const deleted = deleteScene(id)
  if (!deleted) return Response.json({ error: 'Missing or built-in scene' }, { status: 409 })
  return Response.json({ ok: true })
})
