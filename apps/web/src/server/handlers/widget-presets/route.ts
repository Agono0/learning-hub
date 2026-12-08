/**
 * /api/widget-presets (spec 06.06 DSG-506, migration 295).
 *
 * GET  -> { presets: [{ presetId, name, widget, config, position }] } in saved order.
 * POST { presetId, name, widget, config?, position? } -> { ok, preset }, or 400 with
 *        { error, code: 'invalid', path } when a field is refused, or 409 with
 *        { error, code: 'limit' } when the preset cap is reached.
 *
 * Identity is the session, read by `requirePrincipal`: no actor id, alias or learner id is taken
 * from the payload, so a caller cannot save a preset into somebody else's list. Validation lives in
 * the repository, so the route, the UI and the database cannot disagree about the rules.
 */
import { z } from 'zod'
import {
  listPresets,
  PresetConflictError,
  PresetValidationError,
  savePreset,
} from '@learning-hub/db/repos/widget-presets'
import { readJson, withRoute } from '@/lib/api'
import { safeMessage } from '@/server/handlers/errors'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const postSchema = z.object({
  presetId: z.string().min(1).max(80),
  name: z.string().min(1).max(200),
  widget: z.string().min(1).max(80),
  config: z.record(z.string(), z.unknown()).optional(),
  position: z.number().int().min(0).max(1000).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ presets: listPresets() })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, postSchema)
  try {
    return Response.json({ ok: true, preset: savePreset(body) })
  } catch (error) {
    if (error instanceof PresetValidationError) {
      return Response.json(
        { error: safeMessage(error), code: 'invalid', path: error.path },
        { status: 400 },
      )
    }
    if (error instanceof PresetConflictError) {
      return Response.json({ error: safeMessage(error), code: 'limit' }, { status: error.status })
    }
    throw error
  }
})
