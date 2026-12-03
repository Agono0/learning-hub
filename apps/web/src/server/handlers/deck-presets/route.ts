/**
 * /api/deck-presets — the named deck option presets a learner can point a deck at (spec 10.101
 * RSD-001 with DKC-002). Reading lists them with the default first; writing names a new one from an
 * option record validated by the same merger the deck settings use.
 */
import { z } from 'zod'
import { DEFAULT_DECK_OPTIONS, mergeDeckOptions } from '@learning-hub/core/deck-options/index'
import {
  createDeckPreset,
  listDeckPresets,
  presetOptions,
  updateDeckPreset,
} from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const optionsSchema = z
  .object({
    maxReviewsPerDay: z.number().int().nullable().optional(),
    newCardsIgnoreReviewCap: z.boolean().optional(),
    maxIntervalDays: z.number().int().nullable().optional(),
    newCardOrder: z.enum(['added', 'random']).optional(),
    siblingHoldDays: z.number().int().optional(),
    easyWeekdays: z.number().int().optional(),
  })
  .optional()

const saveSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(80),
  options: optionsSchema,
})

const shape = (row: ReturnType<typeof listDeckPresets>[number]) => ({
  id: row.id,
  name: row.name,
  isDefault: row.isDefault,
  options: presetOptions(row),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const rows = listDeckPresets()
  return Response.json({ presets: rows.map(shape) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, saveSchema)
  const merged = mergeDeckOptions(DEFAULT_DECK_OPTIONS, body.options ?? {})
  if (!merged.ok) {
    return Response.json({ error: merged.error, field: merged.field }, { status: 400 })
  }
  const row = body.id
    ? updateDeckPreset(body.id, body.name, merged.options)
    : createDeckPreset(body.name, merged.options)
  if (!row) return Response.json({ error: 'preset not found or is the default' }, { status: 404 })
  return Response.json({ ok: true, preset: shape(row) })
})
