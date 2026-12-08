/**
 * /api/ambient/presets — saved mixer presets (AMB-103).
 *
 * A preset is channels only, so one preset applies in every scene. The sound
 * bar lists them in creation order and the menu is capped (MIXER_PRESET_MAX),
 * which is why the store refuses the 41st instead of growing forever.
 */
import { z } from 'zod'
import { MIXER_LIMITS } from '@learning-hub/core/audio/mixer'
import { soundIds } from '@learning-hub/core/audio/generators'
import {
  MIXER_PRESET_NAME_MAX,
  listMixerPresets,
  saveMixerPreset,
} from '@learning-hub/db/repos/mixer-presets'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const channelSchema = z.object({
  sound: z.string().refine((id) => soundIds().includes(id), { message: 'unknown sound id' }),
  volume: z.number().min(0).max(1),
  on: z.boolean(),
  pan: z.number().min(-1).max(1).optional(),
  seed: z.number().int().nonnegative().optional(),
})

const saveSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  name: z.string().trim().min(1).max(MIXER_PRESET_NAME_MAX),
  channels: z.array(channelSchema).min(1).max(MIXER_LIMITS.maxChannels),
  sceneId: z.string().min(1).max(64).nullable().optional(),
})

/** GET /api/ambient/presets — every saved preset, oldest first. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ ok: true, presets: listMixerPresets() })
})

/** POST /api/ambient/presets — save the mixer as a preset, or update one by id. */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, saveSchema)
  const result = saveMixerPreset(body)
  if (!result.ok) {
    const status = result.error === 'preset-limit' ? 409 : 400
    return Response.json({ ok: false, error: result.error }, { status })
  }
  return Response.json({ ok: true, preset: result.preset }, { status: body.id ? 200 : 201 })
})
