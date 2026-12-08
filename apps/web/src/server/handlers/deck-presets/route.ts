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
} from '@learning-hub/db/repos/deck-presets'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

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

const createSchema = z.object({ name: z.string().min(1).max(80), options: optionsSchema })

const shape = (row: ReturnType<typeof listDeckPresets>[number]) => ({
  id: row.id,
  name: row.name,
  isDefault: row.isDefault,
  options: presetOptions(row),
})

export const GET = withRoute(async (req: Request) => {
  await requirePrincipal(req, { capability: 'content.read' })
  const rows = listDeckPresets()
  return Response.json({ presets: rows.map(shape) })
})

export const POST = withRoute(async (req: Request) => {
  await requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, createSchema)
  const merged = mergeDeckOptions(DEFAULT_DECK_OPTIONS, body.options ?? {})
  if (!merged.ok) {
    return Response.json({ error: merged.error, field: merged.field }, { status: 400 })
  }
  const row = createDeckPreset(body.name.trim(), merged.options)
  return Response.json({ ok: true, preset: shape(row) })
})
