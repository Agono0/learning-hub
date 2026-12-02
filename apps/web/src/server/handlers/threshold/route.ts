/**
 * @file apps/web/src/server/handlers/threshold/route.ts
 * @description Runtime-neutral API handler for Threshold Concepts & Liminal Navigation Studio.
 *
 * Implements:
 * - GET /api/threshold — Retrieves standard benchmark threshold concepts and mimicry boundary probes.
 * - POST /api/threshold — Evaluates liminal trajectory, detects mimicry vs genuine integration,
 *                         or bridges to curriculum gateway transfer.
 *
 * Strictly adheres to AGENTS.md Rule 2 (runtime-neutral, zero node:* imports)
 * and Rule 5 (Zod validation at boundaries).
 */

import { z } from 'zod'
import {
  getStandardThresholdConcepts,
  getStandardMimicryProbes,
  computeThresholdSignificanceIndex,
  computeOscillationIndex,
  evaluateLiminalTrajectory,
  bridgeThresholdToCurriculum,
} from '@learning-hub/core'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const ThresholdActionSchema = z.object({
  action: z
    .enum(['evaluate_trajectory', 'compute_tsi', 'compute_oscillation', 'bridge_curriculum'])
    .default('evaluate_trajectory'),
  conceptId: z.string().default('tc_pointers_memory'),
  selectedOptionIds: z.record(z.string(), z.string()).optional(),
  evaluations: z
    .array(
      z.object({
        timestamp: z.string(),
        confidenceScore: z.number(),
        performanceScore: z.number(),
        isMimicryDetected: z.boolean(),
        notes: z.string(),
      }),
    )
    // Bounded so one request cannot hand the oscillation pass an unbounded series (CLO-109 rule 7).
    .max(200)
    .optional(),
  baseMastery: z.number().min(0).max(1).optional(),
  fluencyScore: z.number().min(0).max(100).optional(),
  phase: z.enum(['PRE_LIMINAL', 'LIMINAL_OSCILLATING', 'POST_LIMINAL_TRANSFORMED']).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const concepts = getStandardThresholdConcepts()
  const probes = getStandardMimicryProbes()

  return Response.json({
    concepts,
    probes,
  })
})

/**
 * A concept id the catalog does not have is a client error. Falling back to the first concept
 * answers for a concept the caller never asked about, with no signal that it did (CLO-109 rule 6).
 */
function requireConcept(conceptId: string) {
  const concept = getStandardThresholdConcepts().find((c) => c.id === conceptId)
  if (!concept) throw new ApiError(404, `Unknown threshold concept: ${conceptId}`)
  return concept
}

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, ThresholdActionSchema)
  const concept = requireConcept(body.conceptId)

  if (body.action === 'evaluate_trajectory') {
    const diagnostic = evaluateLiminalTrajectory(body.conceptId, body.selectedOptionIds ?? {})
    const bridge = bridgeThresholdToCurriculum(
      body.baseMastery ?? 0.8,
      diagnostic.overallFluencyScore,
      diagnostic.phase,
      body.conceptId,
    )
    return Response.json({
      success: true,
      action: body.action,
      diagnostic,
      bridge,
    })
  }

  if (body.action === 'compute_oscillation') {
    const oscillationIndex = computeOscillationIndex(body.evaluations ?? [])
    return Response.json({
      success: true,
      action: body.action,
      oscillationIndex,
    })
  }

  if (body.action === 'compute_tsi') {
    const tsi = computeThresholdSignificanceIndex(concept.criteriaScores)
    return Response.json({
      success: true,
      action: body.action,
      conceptId: concept.id,
      tsi,
    })
  }

  // Action: bridge_curriculum
  const bridge = bridgeThresholdToCurriculum(
    body.baseMastery ?? 0.8,
    body.fluencyScore ?? 85,
    body.phase ?? 'POST_LIMINAL_TRANSFORMED',
    body.conceptId,
  )
  return Response.json({
    success: true,
    action: body.action,
    bridge,
  })
})
