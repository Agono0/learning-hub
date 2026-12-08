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

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

// Every field is bounded: the route evaluates whatever it is handed, so an unbounded string or
// array is work a client can ask for without limit. The limits are generous for real submissions
// (the canonical cases carry nine data values and eight sub-goals) and reject the rest with a 400.
const MAX_RECORD_KEYS = 200
const boundedRecord = () =>
  z
    .record(z.string(), z.number())
    .refine((record) => Object.keys(record).length <= MAX_RECORD_KEYS, {
      message: `at most ${MAX_RECORD_KEYS} keys`,
    })

const AnchoredActionSchema = z.object({
  action: z
    .enum(['evaluate_solution', 'simulate_sensitivity', 'generate_deck'])
    .default('evaluate_solution'),
  caseId: z.string().max(120).default('case-jasper-flight'),
  parameterId: z.string().max(120).optional().default('data-headwind'),
  variedValue: z.number().optional().default(30),
  submission: LearnerSolutionSubmissionSchema.optional(),
  extractedDataValues: boundedRecord().optional(),
  subGoalSequence: z.array(z.string().max(200)).max(40).optional(),
  calculatedSubGoalOutputs: boundedRecord().optional(),
  finalDecisionChoice: z.string().max(200).optional(),
  decisionJustification: z.string().max(5000).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({
    success: true,
    cases: CANONICAL_MACROCONTEXT_CASES,
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, AnchoredActionSchema)
  const macroCase = CANONICAL_MACROCONTEXT_CASES.find((c) => c.id === body.caseId)
  if (!macroCase) {
    return Response.json({ error: `Unknown anchored case: ${body.caseId}` }, { status: 404 })
  }

  if (body.action === 'simulate_sensitivity') {
    if (!macroCase.embeddedData.some((d) => d.id === body.parameterId)) {
      return Response.json(
        { error: `Unknown parameter for ${macroCase.id}: ${body.parameterId}` },
        { status: 400 },
      )
    }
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
