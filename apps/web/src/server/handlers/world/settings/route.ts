/**
 * /api/world/settings — User preferences for 3D world, camera mode, timer theme, and integration.
 */
import { z } from 'zod'
import { normalizeTreeTint } from '@learning-hub/core/world'
import { getWorldSettings, updateWorldSettings } from '@learning-hub/db/repos/world'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const settingsPatchSchema = z.object({
  viewMode: z.enum(['diorama', 'third_person', 'hybrid']).optional(),
  timerTheme: z.enum(['tree', 'hourglass', 'campfire', 'clockwork', 'crystal']).optional(),
  integrationMode: z.enum(['dedicated', 'focus_embedded', 'hud_modal']).optional(),
  soundscape: z.enum(['none', 'birds', 'rain', 'fire', 'wind']).optional(),
  lowPolyQuality: z.enum(['high', 'medium', 'low']).optional(),
  calmSky: z.boolean().optional(),
  treeTint: z
    .string()
    .refine((v) => normalizeTreeTint(v) === v, 'Pick one of the listed tints')
    .optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const settings = getWorldSettings(worldUserId(principal))
  return Response.json({
    ok: true,
    settings,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, settingsPatchSchema)
  const updated = updateWorldSettings(worldUserId(principal), body)

  return Response.json({
    ok: true,
    settings: updated,
  })
})
