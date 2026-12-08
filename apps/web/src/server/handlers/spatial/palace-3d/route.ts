/**
 * /api/spatial/palace-3d — 3D Spatial Memory Palace scenes, archetypes & loci layout.
 *
 * A 3D scene is a view of an existing 2D palace (`palaces` + `palace_items`):
 * its loci are the palace's own items with their real card links.
 *
 * GET `?palaceId=` → the saved scene, or (unsaved) a layout generated from the
 *     palace's items. `&archetype=` → a fresh layout in that archetype (preview
 *     only — nothing is written until POST). GET never writes.
 * POST → save a scene (404 when the palace does not exist).
 */
import { z } from 'zod'
import { generateArchetypeLoci } from '@learning-hub/core/spatial'
import { palace3dSceneSchema } from '@learning-hub/core/spatial/types'
import {
  getPalace3dScene,
  getPalaceForScene,
  listPalaceLociSources,
  upsertPalace3dScene,
} from '@learning-hub/db/repos/palace3d'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const archetypeSchema = z.enum([
  'roman_villa',
  'modern_gallery',
  'cyber_sanctum',
  'renaissance_library',
  'zen_monastery',
])

const sceneQuerySchema = z.object({
  palaceId: z.coerce.number().int().positive(),
  archetype: archetypeSchema.optional(),
})

const DEFAULT_CAMERA = { x: 0, y: 1.6, z: 5, pitch: 0, yaw: 0 }

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { palaceId, archetype } = readQuery(req, sceneQuerySchema)
  // A palace id from the query said nothing about the row (#7089).
  const palace = getPalaceForScene(palaceId, undefined, writeScope(principal))
  if (!palace) throw new ApiError(404, 'palace not found')

  const saved = getPalace3dScene(palaceId)
  if (saved && !archetype) {
    return Response.json({ ok: true, persisted: true, palaceName: palace.name, scene: saved })
  }

  const environmentArchetype = archetype ?? 'roman_villa'
  const scene = {
    palaceId,
    environmentArchetype,
    cameraStartPos: saved?.cameraStartPos ?? DEFAULT_CAMERA,
    spatialLoci: generateArchetypeLoci(environmentArchetype, listPalaceLociSources(palaceId)),
    audioPanningEnabled: saved?.audioPanningEnabled ?? true,
  }
  return Response.json({ ok: true, persisted: false, palaceName: palace.name, scene })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, palace3dSceneSchema)
  // The same question before a write (#7089): the scene is saved onto a palace the caller can reach.
  if (!getPalaceForScene(body.palaceId, undefined, writeScope(principal)))
    throw new ApiError(404, 'palace not found')

  const saved = upsertPalace3dScene({
    palaceId: body.palaceId,
    environmentArchetype: body.environmentArchetype,
    cameraStartPos: body.cameraStartPos,
    spatialLoci: body.loci,
    audioPanningEnabled: body.audioPanningEnabled,
  })

  return Response.json({ ok: true, persisted: true, scene: saved })
})
