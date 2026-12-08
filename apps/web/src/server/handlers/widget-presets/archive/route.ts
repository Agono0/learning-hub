/**
 * /api/widget-presets/archive (spec 06.06 DSG-506, migration 295).
 *
 * POST { presetId } -> { ok: true }. Archiving keeps the row so a sync merge cannot bring a
 * deliberately removed preset back; the catalog simply stops listing it. 404 when the preset is
 * unknown. Identity is the session via `requirePrincipal`; the payload names a preset, never a user.
 */
import { z } from 'zod'
import { archivePreset, PresetConflictError } from '@learning-hub/db/repos/widget-presets'
import { readJson, withRoute } from '@/lib/api'
import { safeMessage } from '@/server/handlers/errors'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const postSchema = z.object({ presetId: z.string().min(1).max(80) })

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, postSchema)
  try {
    archivePreset(body.presetId)
    return Response.json({ ok: true })
  } catch (error) {
    if (error instanceof PresetConflictError) {
      return Response.json(
        { error: safeMessage(error), code: 'not_found' },
        { status: error.status },
      )
    }
    throw error
  }
})
