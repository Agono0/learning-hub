import { z } from 'zod'
import {
  deleteScene,
  ensureBuiltinScenes,
  listHiddenSceneIds,
  listScenes,
  saveScene,
  sceneWorkspaceId,
} from '@learning-hub/db/repos/scenes'
import { readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

/** GET /api/scenes — installed scenes (not deleted), oldest first. */
export const GET = withRoute(async (req: Request) => {
  // A scene is a workspace's row now (`scenes.workspace_id`, #6955), so the list is the caller's
  // workspace plus the built-ins, and the seed writes into that workspace. A session and nothing
  // else: the row is read for a person, and a key has no workspace to read.
  const principal = requireSessionOnly(req)
  const workspaceId = sceneWorkspaceId(principal.workspaceId)
  ensureBuiltinScenes(workspaceId)
  const rows = listScenes(workspaceId)
  // Which of them the list leaves out (AMB-14102 rule 1): the client needs the
  // ids to filter and to count, and one field keeps both from drifting.
  return Response.json({ scenes: rows, hidden: listHiddenSceneIds(workspaceId) })
})

/**
 * POST /api/scenes — validate and save a scene document. The body IS the
 * scene document (core `Scene` schema v1); validation errors come back as a
 * list so import/share flows can show them (AMB-010 acceptance).
 */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, z.unknown())
  const result = saveScene(body, { workspaceId: sceneWorkspaceId(principal.workspaceId) })
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 })
  return Response.json({ scene: result.scene }, { status: 201 })
})

/** DELETE /api/scenes?id=... — soft-delete; built-ins refuse with 409. */
export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const id = new URL(req.url).searchParams.get('id') ?? ''
  if (!id) return Response.json({ error: 'id query param required' }, { status: 400 })
  // The id is the document's, so the workspace is the caller's: a row from another workspace is not
  // theirs to delete, and answers the same 409 a missing row does.
  const deleted = deleteScene(id, sceneWorkspaceId(principal.workspaceId))
  if (!deleted) return Response.json({ error: 'Missing or built-in scene' }, { status: 409 })
  return Response.json({ ok: true })
})
