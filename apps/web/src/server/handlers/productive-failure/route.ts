/**
 * @file apps/web/src/server/handlers/productive-failure/route.ts
 * @description Runtime-neutral API handler for Productive Failure & Canonical Consolidation Studio.
 *
 * Implements:
 * - GET /api/productive-failure — Retrieves canonical multidisciplinary scenarios.
 * - POST /api/productive-failure — Evaluates student representations, computes quantitative
 *                                 Productive Failure metrics (PFI, GDI, ISS, CIG, ATS),
 *                                 or generates calibrated FSRS-6 card decks.
 *
 * Strictly adheres to AGENTS.md Rule 2 (runtime-neutral, zero node:* imports)
 * and Rule 5 (Zod validation at boundaries).
 */

import { z } from 'zod'
import {
  calculatePFMetrics,
  evaluateStudentRepresentation,
  generatePFFSRSCards,
  getCanonicalPFScenarios,
  ImpasseAnalysisSchema,
  resolvePFRequest,
  resolvePFScenario,
  resolveRepresentationInput,
  StudentGeneratedRepresentationSchema,
} from '@learning-hub/core/productive-failure'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const PFActionSchema = z.object({
  action: z
    .enum(['calculate_metrics', 'evaluate_representation', 'generate_deck'])
    .default('calculate_metrics'),
  scenarioId: z.string().default('pf-variance-dispersion'),
  representationInput: z
    .object({
      title: z.string().min(1),
      description: z.string().default(''),
      mechanism: z.string().default(''),
      structuralFeatures: z.array(z.string()).default([]),
    })
    .optional(),
  representations: z.array(StudentGeneratedRepresentationSchema).optional(),
  impasse: ImpasseAnalysisSchema.optional(),
  consolidationRatings: z
    .object({
      featureAlignment: z.number().min(0).max(100).default(80),
      parameterMapping: z.number().min(0).max(100).default(80),
      invariantGrasp: z.number().min(0).max(100).default(80),
    })
    .optional(),
  transferResults: z
    .array(
      z.object({
        probeId: z.string(),
        isCorrect: z.boolean(),
        confidence: z.number().min(1).max(5).default(3),
      }),
    )
    .optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const scenarios = getCanonicalPFScenarios()
  return Response.json({
    success: true,
    scenarios,
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, PFActionSchema)
  const { scenario, scenarioFallback } = resolvePFScenario(body.scenarioId)

  if (body.action === 'evaluate_representation') {
    const { input, substituted } = resolveRepresentationInput(body.representationInput)
    const evaluation = evaluateStudentRepresentation(scenario.id, input)

    return Response.json({
      success: true,
      action: body.action,
      representation: evaluation,
      scenarioId: scenario.id,
      scenarioFallback,
      substituted: substituted ? ['representationInput'] : [],
    })
  }

  // Every stand-in the metrics are computed from is named in the response: a bare POST is scored
  // against the scenario's exemplars and these constants, and a caller that shows the numbers
  // without reading `substituted` would be showing invented inputs as the learner's own.
  const { params, substituted } = resolvePFRequest(body.scenarioId, body)
  const metrics = calculatePFMetrics(params)

  if (body.action === 'generate_deck') {
    const deck = generatePFFSRSCards(scenario, metrics)
    return Response.json({
      success: true,
      action: body.action,
      scenarioId: scenario.id,
      scenarioFallback,
      substituted,
      metrics,
      deck,
    })
  }

  return Response.json({
    success: true,
    action: body.action,
    scenarioId: scenario.id,
    scenarioFallback,
    substituted,
    metrics,
  })
})
