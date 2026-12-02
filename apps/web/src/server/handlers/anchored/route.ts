/**
 * @file apps/web/src/server/handlers/anchored/route.ts
 * @description Runtime-neutral API handler for Anchored Instruction & Situated Problem Solving.
 *
 * Implements:
 * - GET /api/anchored — Retrieves canonical macrocontext cases.
 * - POST /api/anchored — Evaluates situated problem solving solutions (EIER, SGAI, CPR, IKRS),
 *                        runs sensitivity simulations, and exports calibrated FSRS decks.
 *
 * Strictly adheres to AGENTS.md Rule 2 (runtime-neutral, zero node:* imports)
 * and Rule 5 (Zod validation at boundaries).
 */

import { z } from 'zod'
import {
  CANONICAL_MACROCONTEXT_CASES,
  LearnerSolutionSubmissionSchema,
  evaluateAnchoredSolution,
  simulateAnchoredSensitivity,
  generateAnchoredFSRSDeck,
} from '@learning-hub/core/anchored'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const AnchoredActionSchema = z.object({
  action: z
    .enum(['evaluate_solution', 'simulate_sensitivity', 'generate_deck'])
    .default('evaluate_solution'),
  caseId: z.string().default('case-jasper-flight'),
  parameterId: z.string().optional().default('data-headwind'),
  variedValue: z.number().optional().default(30),
  submission: LearnerSolutionSubmissionSchema.optional(),
  extractedDataValues: z.record(z.string(), z.number()).optional(),
  subGoalSequence: z.array(z.string()).optional(),
  calculatedSubGoalOutputs: z.record(z.string(), z.number()).optional(),
  finalDecisionChoice: z.string().optional(),
  decisionJustification: z.string().optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  return Response.json({
    success: true,
    cases: CANONICAL_MACROCONTEXT_CASES,
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, AnchoredActionSchema)
  const macroCase = CANONICAL_MACROCONTEXT_CASES.find((c) => c.id === body.caseId)
  if (!macroCase) {
    return Response.json({ error: `Unknown anchored case: ${body.caseId}` }, { status: 404 })
  }

  if (body.action === 'simulate_sensitivity') {
    const simulation = simulateAnchoredSensitivity(macroCase, body.parameterId, body.variedValue)
    return Response.json({
      success: true,
      action: body.action,
      caseId: macroCase.id,
      simulation,
    })
  }

  const hasAnswer =
    body.submission !== undefined ||
    body.extractedDataValues !== undefined ||
    body.subGoalSequence !== undefined ||
    body.calculatedSubGoalOutputs !== undefined ||
    body.finalDecisionChoice !== undefined ||
    body.decisionJustification !== undefined
  // An evaluation needs the learner's own answer. Only the deck export may fall back to the
  // case's model answer, because it studies the case rather than grading anyone.
  if (body.action === 'evaluate_solution' && !hasAnswer) {
    return Response.json(
      { error: 'submission is required: send submission or the answer fields to evaluate' },
      { status: 400 },
    )
  }

  // Answer fields the caller left out are filled from the case's model answer below. Name them in
  // the response so a partial payload is never mistaken for a fully learner-written answer
  // (CLO-108 rule 6). A full `submission` object defaults nothing.
  const defaulted =
    body.submission !== undefined
      ? []
      : (
          [
            ['extractedDataValues', body.extractedDataValues],
            ['subGoalSequence', body.subGoalSequence],
            ['calculatedSubGoalOutputs', body.calculatedSubGoalOutputs],
            ['finalDecisionChoice', body.finalDecisionChoice],
            ['decisionJustification', body.decisionJustification],
          ] as const
        )
          .filter(([, value]) => value === undefined)
          .map(([name]) => name)

  // Construct submission from nested object or top-level payload fields
  const submission = body.submission ?? {
    caseId: body.caseId ?? macroCase.id,
    extractedDataValues: body.extractedDataValues ?? {
      'data-dist-oneway': 120,
      'data-cruising-speed': 100,
      'data-headwind': 20,
      'data-fuel-burn': 8.0,
      'data-total-fuel': 36,
      'data-reserve-required': 5,
    },
    subGoalSequence: body.subGoalSequence ?? macroCase.subGoalHierarchy.map((sg) => sg.id),
    calculatedSubGoalOutputs:
      body.calculatedSubGoalOutputs ??
      Object.fromEntries(macroCase.subGoalHierarchy.map((sg) => [sg.id, sg.expectedValue])),
    finalDecisionChoice: body.finalDecisionChoice ?? 'delay_departure',
    decisionJustification:
      body.decisionJustification ??
      'Analyzing multi-constraint boundary conditions against safety limits.',
  }

  const evaluation = evaluateAnchoredSolution(macroCase, submission)

  if (body.action === 'generate_deck') {
    const deck = generateAnchoredFSRSDeck(macroCase, evaluation)
    return Response.json({ success: true, action: body.action, defaulted, ...deck })
  }

  // Default: evaluate_solution
  return Response.json({
    success: true,
    action: body.action,
    caseId: macroCase.id,
    defaulted,
    evaluation,
  })
})
