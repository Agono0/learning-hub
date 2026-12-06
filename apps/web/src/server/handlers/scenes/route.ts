import { z } from 'zod'
import {
  deleteScene,
  ensureBuiltinScenes,
  listHiddenSceneIds,
  listScenes,
  saveScene,
} from '@learning-hub/db/repos/scenes'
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
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, z.unknown())
  const result = saveScene(body)
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 })
  return Response.json({ scene: result.scene }, { status: 201 })
})

/**
 * DELETE /api/scenes?id=... — soft-delete; built-ins refuse with 409.
 *
 * This asks for `content.delete`, not the `content.edit` the save asks for (#3130). The catalog
 * calls it "Delete shared content"; the repo's other two DELETE routes ask it
 * (`decks/[id]`, `reading/inbox/[id]`); and hiding a scene is a separate, reversible path
 * (`scenePrefs.hidden`), so this route is the removal and not the hide.
 */
export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = new URL(req.url).searchParams.get('id') ?? ''
  if (!id) return Response.json({ error: 'id query param required' }, { status: 400 })
  const deleted = deleteScene(id)
  if (!deleted) return Response.json({ error: 'Missing or built-in scene' }, { status: 409 })
  return Response.json({ ok: true })
})
