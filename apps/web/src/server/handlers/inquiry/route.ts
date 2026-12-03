/**
 * @file apps/web/src/server/handlers/inquiry/route.ts
 * @description Runtime-neutral API handler for Scientific Inquiry & Discovery Studio.
 *
 * Implements:
 * - GET /api/inquiry — Retrieves canonical inquiry laboratory suites.
 * - POST /api/inquiry — Executes simulation trials, evaluates VOTAT variable control,
 *                      and exports calibrated FSRS-6 review flashcards.
 *
 * Strictly adheres to AGENTS.md Rule 2 (runtime-neutral, zero node:* imports)
 * and Rule 5 (Zod validation at boundaries).
 */

import { z } from 'zod'
import {
  AnomalousDataReactionEnum,
  calculateInquiryMetrics,
  generateInquiryFSRSCards,
  getCanonicalInquiryLabs,
  getInquiryLabById,
  InquiryTrialResultSchema,
  runInquiryTrial,
} from '@learning-hub/core/inquiry'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const InquiryActionSchema = z.object({
  action: z.enum(['run_trial', 'calculate_metrics', 'generate_deck']).default('calculate_metrics'),
  labId: z.string().default('lab-pendulum-period'),
  trialIndex: z.number().int().nonnegative().default(0),
  variableSettings: z.record(z.string(), z.number()).default({}),
  previousSettings: z.record(z.string(), z.number()).optional(),
  anomalousReaction: AnomalousDataReactionEnum.optional(),
  anomalousExplanation: z.string().optional(),
  falsificationTrialCount: z.number().int().min(0).default(1),
  finalHypothesisCapturesInvariant: z.boolean().default(true),
  /** The learner's real trial list. When present, rigor is scored over it instead of
   *  over the two trials this handler synthesizes from the request (spec 44-07). */
  trials: z.array(InquiryTrialResultSchema).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const labs = getCanonicalInquiryLabs()
  return Response.json({
    success: true,
    labs,
  })
})

export const POST = withRoute(async (req) => {
  requirePrincipal(req)
  const body = await readJson(req, InquiryActionSchema)
  const lab = getInquiryLabById(body.labId)
  if (!lab) throw new ApiError(404, `Unknown inquiry lab: ${body.labId}`)

  // A setting outside the variable's declared range is not a trial this lab can run.
  // The simulation used to accept any number, so a length of 100 m or a negative mass
  // produced confident-looking output for a condition the apparatus cannot reach
  // (spec 44-07). Unknown variable ids are left alone: the engine ignores them.
  for (const [variableId, value] of Object.entries({
    ...body.previousSettings,
    ...body.variableSettings,
  })) {
    const variable = lab.independentVariables.find((v) => v.id === variableId)
    if (!variable) continue
    if (value < variable.min || value > variable.max) {
      throw new ApiError(
        400,
        `${variableId} must be between ${variable.min} and ${variable.max} ${variable.unit}, got ${value}`,
      )
    }
  }

  if (body.action === 'run_trial') {
    const trial = runInquiryTrial(
      lab,
      body.trialIndex,
      body.variableSettings,
      body.previousSettings,
    )
    return Response.json({
      success: true,
      action: body.action,
      labId: lab.id,
      trial,
    })
  }

  // Construct standard trial sequence for metrics calculation
  const t1 = runInquiryTrial(
    lab,
    0,
    body.previousSettings ??
      lab.independentVariables.reduce((acc, v) => ({ ...acc, [v.id]: v.defaultValue }), {}),
  )
  const t2 = runInquiryTrial(lab, 1, body.variableSettings, t1.variableSettings)

  const anomalousSubmissions = body.anomalousReaction
    ? [
        {
          anomalyId: lab.anomalousScenarios[0]?.id ?? 'anomaly-1',
          reaction: body.anomalousReaction,
          articulatedExplanation: body.anomalousExplanation ?? 'Restructured schema',
        },
      ]
    : []

  // Real trials when the caller sends them: the synthesized pair is a fallback for a
  // studio that only reports its latest condition, and scoring rigor over it invents a
  // two-trial history the learner may not have run (spec 44-07).
  const trials = body.trials && body.trials.length > 0 ? body.trials : [t1, t2]

  const metrics = calculateInquiryMetrics({
    lab,
    trials,
    anomalousSubmissions,
    falsificationTrialCount: body.falsificationTrialCount,
    finalHypothesisCapturesInvariant: body.finalHypothesisCapturesInvariant,
  })

  if (body.action === 'generate_deck') {
    const deck = generateInquiryFSRSCards(lab, metrics)
    return Response.json({
      success: true,
      action: body.action,
      labId: lab.id,
      metrics,
      deck,
    })
  }

  return Response.json({
    success: true,
    action: body.action,
    labId: lab.id,
    metrics,
  })
})
