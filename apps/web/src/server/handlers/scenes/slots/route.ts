/**
 * /api/scenes/slots — which scene a part of the day opens (AMB-1203).
 *
 * Four slots, each optionally bound to one scene. The resolver lives in core
 * (`resolveSceneForSlot`) and falls back to the previous slot, then to the
 * first installed scene, so the screen never opens empty because a bound scene
 * was deleted.
 */
import { z } from 'zod'
import { SCENE_SLOTS, resolveSceneForSlot, slotForHour } from '@learning-hub/core'
import { listSceneSlots, listScenes, setSceneSlot } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const putSchema = z.object({
  slot: z.enum(SCENE_SLOTS),
  /** `null` clears the slot. */
  sceneId: z.string().min(1).max(64).nullable(),
})

/** GET /api/scenes/slots — the bindings and the scene that would open right now. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const slots = listSceneSlots()
  const installed = listScenes().map((row) => row.id)
  const hour = new Date().getHours()
  const resolved = resolveSceneForSlot(slots, hour, installed, installed[0] ?? null)
  return Response.json({
    ok: true,
    slots,
    hour,
    nowSlot: slotForHour(hour),
    resolved,
  })
})

/** PUT /api/scenes/slots — bind one scene to a slot, or clear it. */
export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, putSchema)
  if (body.sceneId && !listScenes().some((row) => row.id === body.sceneId)) {
    return Response.json({ ok: false, error: 'unknown-scene' }, { status: 404 })
  }
  setSceneSlot(body.slot, body.sceneId)
  return Response.json({ ok: true, slots: listSceneSlots() })
})
