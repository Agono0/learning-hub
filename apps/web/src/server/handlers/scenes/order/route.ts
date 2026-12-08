/**
 * /api/scenes/order — the scene catalog order (AMB-1206).
 *
 * The picker's order is explicit data, not creation time: a user who drags
 * "Deep work" to the top expects it there tomorrow, on every device. Both
 * routes resolve the owner from the session.
 */
import { z } from 'zod'
import { SCENE_LIMITS, canAddScene, orderScenes } from '@learning-hub/core/ambient/scene-catalog'
import {
  sceneWorkspaceId,
  listScenes,
  moveSceneTo,
  setSceneOrder,
} from '@learning-hub/db/repos/scenes'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const moveSchema = z.object({
  id: z.string().min(1).max(64),
  /** Target index in the current list; clamped to the ends by `moveScene`. */
  toIndex: z.number().int().min(0).max(SCENE_LIMITS.maxScenes),
})

const orderSchema = z.object({
  ids: z.array(z.string().min(1).max(64)).max(SCENE_LIMITS.maxScenes),
})

/** GET /api/scenes/order — scene ids in catalog order, plus whether a new one fits. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const rows = orderScenes(
    listScenes(sceneWorkspaceId(principal.workspaceId)).map((row) => ({
      id: row.id,
      name: row.name,
      sortOrder: row.sortOrder,
      builtIn: row.builtIn,
    })),
  )
  return Response.json({
    ok: true,
    order: rows.map((row) => row.id),
    scenes: rows,
    canAdd: canAddScene(rows.length),
  })
})

/** POST /api/scenes/order — move one scene to a new position. */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, moveSchema)
  // A built-in id exists once per workspace since 771 (#7052), so a move names the workspace whose
  // order it is rewriting.
  const order = moveSceneTo(body.id, body.toIndex, sceneWorkspaceId(principal.workspaceId))
  return Response.json({ ok: true, order })
})

/** PUT /api/scenes/order — write the full order in one transaction. */
export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, orderSchema)
  const installed = listScenes(sceneWorkspaceId(principal.workspaceId)).map((row) => row.id)
  // Refuse an order that invents ids or drops scenes: a stale client must not
  // be able to hide a scene from the picker by sending a short list.
  if (body.ids.length !== installed.length) {
    return Response.json({ ok: false, error: 'order-mismatch' }, { status: 409 })
  }
  const known = new Set(installed)
  if (body.ids.some((id) => !known.has(id))) {
    return Response.json({ ok: false, error: 'unknown-scene' }, { status: 409 })
  }
  setSceneOrder(body.ids, sceneWorkspaceId(principal.workspaceId))
  return Response.json({ ok: true, order: body.ids })
})
