/**
 * @file apps/web/src/server/handlers/contrasting/route.ts
 * @description Runtime-neutral API handler for Contrasting Cases & Inventing with Examples.
 *
 * Implements:
 * - GET /api/contrasting — Retrieves all canonical contrasting case sets.
 * - POST /api/contrasting — Evaluates learner invented metric (FDRS, IMI, PFRI, CDTS)
 *                          and generates calibrated FSRS-6 decks.
 *
 * Strictly adheres to AGENTS.md Rule 2 (runtime-neutral, zero node:* imports)
 * and Rule 5 (Zod validation at boundaries).
 */

import { z } from 'zod'
import {
  CANONICAL_CONTRASTING_SETS,
  InventedMetricSubmissionSchema,
  evaluateContrastingAttempt,
  generateContrastingFSRSDeck,
} from '@learning-hub/core/contrasting'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const ContrastingActionSchema = z.object({
  action: z.enum(['evaluate_invention', 'generate_deck']).default('evaluate_invention'),
  setId: z.string().default('set-density-buoyancy'),
  submission: InventedMetricSubmissionSchema.optional(),
  inventedMetricName: z.string().optional(),
  formulaDescription: z.string().optional(),
  selectedDimensionIds: z.array(z.string()).optional(),
  variantRankings: z.array(z.string()).optional(),
  impasseEncountered: z.boolean().optional(),
  reflectionNotes: z.string().optional(),
  /** generate_deck only: the CDTS (0 to 100) the deck is scaled to, in place of the one just evaluated. */
  cdtsBaseline: z.number().min(0).max(100).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({
    success: true,
    sets: CANONICAL_CONTRASTING_SETS,
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, ContrastingActionSchema)
  const caseSet = CANONICAL_CONTRASTING_SETS.find((s) => s.id === body.setId)
  if (!caseSet) throw new ApiError(404, `Unknown contrasting set: ${body.setId}`)
  // A submission scored against a different set than the body names would be
  // graded against cases the caller never saw (RSN-151).
  if (body.submission && body.submission.setId !== body.setId) {
    throw new ApiError(
      400,
      `submission.setId ${body.submission.setId} does not match setId ${body.setId}`,
    )
  }

  // Learner fields the caller left out are filled with a model answer below. Name them in the
  // response so a request with no learner input is not read as a learner result (RSN-151).
  const defaulted =
    body.submission !== undefined
      ? []
      : (
          [
            ['inventedMetricName', body.inventedMetricName],
            ['formulaDescription', body.formulaDescription],
            ['selectedDimensionIds', body.selectedDimensionIds],
            ['variantRankings', body.variantRankings],
            ['impasseEncountered', body.impasseEncountered],
            ['reflectionNotes', body.reflectionNotes],
          ] as const
        )
          .filter(([, value]) => value === undefined)
          .map(([name]) => name)

  const submission = body.submission ?? {
    setId: caseSet.id,
    inventedMetricName: body.inventedMetricName ?? 'My Invariant Metric',
    formulaDescription:
      body.formulaDescription ??
      'Dividing mass by volume coordinates space and matter across contrasting cylinders.',
    selectedDimensionIds:
      body.selectedDimensionIds ??
      caseSet.dimensions.filter((d) => d.isDeepDimension).map((d) => d.id),
    variantRankings: body.variantRankings ?? caseSet.variants.map((v) => v.id),
    impasseEncountered: body.impasseEncountered ?? true,
    reflectionNotes:
      body.reflectionNotes ??
      'Notice that heavy objects float if their volume is large, while light objects sink if small.',
  }

  const evaluation = evaluateContrastingAttempt(caseSet, submission)

  if (body.action === 'generate_deck') {
    const scaled =
      body.cdtsBaseline === undefined ? evaluation : { ...evaluation, cdts: body.cdtsBaseline }
    const deck = generateContrastingFSRSDeck(caseSet, scaled)
    return Response.json({ ...deck, defaulted })
  }

  // Default: evaluate_invention
  return Response.json({
    success: true,
    action: body.action,
    setId: caseSet.id,
    defaulted,
    evaluation,
  })
})
