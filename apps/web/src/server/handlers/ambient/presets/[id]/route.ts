/**
 * /api/ambient/presets/:id — rename or delete one saved mixer preset.
 */
import { z } from 'zod'
import {
  MIXER_PRESET_NAME_MAX,
  deleteMixerPreset,
  renameMixerPreset,
} from '@learning-hub/db/repos/mixer-presets'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit'],
} as const

const renameSchema = z.object({
  name: z.string().trim().min(1).max(MIXER_PRESET_NAME_MAX),
})

/** PATCH /api/ambient/presets/:id — rename. */
export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const body = await readJson(req, renameSchema)
  const result = renameMixerPreset(id, body.name)
  if (!result.ok) {
    const status = result.error ? 400 : 404
    return Response.json({ ok: false, error: result.error ?? 'missing' }, { status })
  }
  return Response.json({ ok: true })
})

/** DELETE /api/ambient/presets/:id — remove the preset. Scenes keep their own mixer. */
export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const { id } = await ctx.params
  const deleted = deleteMixerPreset(id)
  if (!deleted) return Response.json({ ok: false, error: 'missing' }, { status: 404 })
  return Response.json({ ok: true })
})
