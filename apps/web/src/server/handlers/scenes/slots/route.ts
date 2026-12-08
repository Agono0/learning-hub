/**
 * /api/scenes/slots — which scene a part of the day opens (AMB-1203).
 *
 * Four slots, each optionally bound to one scene, and four editable boundaries
 * in minutes from local midnight. The resolver lives in core
 * (`resolveSceneForSlotAtMinute`) and falls back to the previous slot, then to
 * the first installed scene, so the screen never opens empty because a bound
 * scene was deleted.
 */
import { z } from 'zod'
import {
  SCENE_SLOTS,
  resolveSceneForSlotAtMinute,
  slotBoundariesValid,
  slotForMinute,
  type SlotBoundaries,
} from '@learning-hub/core/ambient/scene-catalog'
import {
  sceneWorkspaceId,
  listSceneSlotBoundaries,
  listSceneSlots,
  listScenes,
  setSceneSlot,
  setSceneSlotBoundary,
} from '@learning-hub/db/repos/scenes'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const putSchema = z.object({
  slot: z.enum(SCENE_SLOTS),
  /** `null` clears the slot. */
  sceneId: z.string().min(1).max(64).nullable(),
})

const patchSchema = z.object({
  boundaries: z.object({
    morning: z.number().int().min(0).max(1439),
    day: z.number().int().min(0).max(1439),
    evening: z.number().int().min(0).max(1439),
    night: z.number().int().min(0).max(1439),
  }),
})

/** GET /api/scenes/slots — the bindings and the scene that would open right now. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const workspaceId = sceneWorkspaceId(principal.workspaceId)
  // Slots and boundaries are one workspace's since 771 (#7052): the key is `(workspace_id, slot)`,
  // so reading without the workspace would mix every workspace's bindings together.
  const slots = listSceneSlots(workspaceId)
  const installed = listScenes(workspaceId).map((row) => row.id)
  const boundaries = listSceneSlotBoundaries(workspaceId)
  const now = new Date()
  const minute = now.getHours() * 60 + now.getMinutes()
  const resolved = resolveSceneForSlotAtMinute(
    slots,
    minute,
    installed,
    installed[0] ?? null,
    boundaries,
  )
  return Response.json({
    ok: true,
    slots,
    boundaries,
    minute,
    nowSlot: slotForMinute(minute, boundaries),
    resolved,
  })
})

/** PUT /api/scenes/slots — bind one scene to a slot, or clear it. */
export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, putSchema)
  const workspaceId = sceneWorkspaceId(principal.workspaceId)
  if (body.sceneId && !listScenes(workspaceId).some((row) => row.id === body.sceneId)) {
    return Response.json({ ok: false, error: 'unknown-scene' }, { status: 404 })
  }
  setSceneSlot(body.slot, body.sceneId, workspaceId)
  return Response.json({ ok: true, slots: listSceneSlots(workspaceId) })
})

/**
 * PATCH /api/scenes/slots — move the four boundaries (AMB-1203 rule 1).
 *
 * The whole set arrives at once and is refused as a set when the order breaks,
 * because one boundary is only meaningful against the other three. Minutes are
 * device-local: nothing here converts to UTC, so a zone change re-resolves the
 * current slot without rewriting a row (rule 7). A boundary edit never starts a
 * session or plays audio (rule 5).
 */
export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const workspaceId = sceneWorkspaceId(principal.workspaceId)
  const body = await readJson(req, patchSchema)
  const boundaries = body.boundaries as SlotBoundaries
  if (!slotBoundariesValid(boundaries)) {
    return Response.json({ ok: false, error: 'invalid-boundaries' }, { status: 400 })
  }
  for (const slot of SCENE_SLOTS) setSceneSlotBoundary(slot, boundaries[slot], workspaceId)
  return Response.json({ ok: true, boundaries: listSceneSlotBoundaries(workspaceId) })
})
