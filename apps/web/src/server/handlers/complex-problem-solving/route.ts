/**
 * Runtime-neutral API handler for Complex Problem Solving (CPS) Micro-World Studio
 *
 * Grounded in:
 * - Dietrich Dörner (1996) The Logic of Failure
 * - Frensch & Funke (1995) Complex Problem Solving: The European Perspective
 * - Jens Rasmussen (1983) Skills, Rules, and Knowledge (SRK) Framework
 */

import { z } from 'zod'
import {
  getMicroWorldScenario,
  listMicroWorldScenarios,
  simulateMicroWorldStep,
  evaluateCPSSession,
  generateCPSFSRSDeck,
  MicroWorldStateSchema,
  CPSSessionEvaluationSchema,
  resolveCPSLocale,
} from '@learning-hub/core/complex-problem-solving'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const postCPSBodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('step'),
    scenarioId: z.string(),
    currentState: MicroWorldStateSchema,
    selectedPolicyIds: z.array(z.string()),
    inspectedVariableIds: z.array(z.string()).optional(),
  }),
  z.object({
    action: z.literal('evaluate'),
    scenarioId: z.string(),
    finalState: MicroWorldStateSchema,
  }),
  z.object({
    action: z.literal('deck'),
    scenarioId: z.string(),
    evaluation: CPSSessionEvaluationSchema.optional(),
  }),
])

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const id = url.searchParams.get('id')

  if (id) {
    const scenario = getMicroWorldScenario(id)
    if (!scenario) {
      return Response.json({ ok: false, error: 'Scenario not found' }, { status: 404 })
    }
    return Response.json({ ok: true, scenario })
  }

  return Response.json({
    ok: true,
    scenarios: listMicroWorldScenarios(),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, postCPSBodySchema)
  // The engine writes its own sentences in the reader's language (CPX-101, CPX-102).
  const locale = resolveCPSLocale(req.headers.get('accept-language'))

  // A mistyped scenario id used to be evaluated against the first canonical
  // scenario, so a learner could be graded on a world they never saw (CPX-101).
  const scenario = getMicroWorldScenario(body.scenarioId)
  if (!scenario) {
    return Response.json(
      { ok: false, error: `Unknown micro-world scenario: ${body.scenarioId}` },
      { status: 404 },
    )
  }

  if (body.action === 'step') {
    const result = simulateMicroWorldStep(
      body.scenarioId,
      body.currentState,
      body.selectedPolicyIds,
      body.inspectedVariableIds || [],
      locale,
    )
    return Response.json({ ok: true, scenarioId: scenario.id, result })
  }

  if (body.action === 'evaluate') {
    const evaluation = evaluateCPSSession(body.scenarioId, body.finalState, locale)
    const deck = generateCPSFSRSDeck(body.scenarioId, evaluation)
    return Response.json({
      ok: true,
      scenarioId: scenario.id,
      evaluation,
      deck,
    })
  }

  if (body.action === 'deck') {
    // A supplied evaluation is only trusted for the scenario it was computed from.
    // Its pathology list drives the extra review card, so a mismatched pair would let
    // a caller mint a card for a failure the world never showed (CPX-103).
    if (body.evaluation && body.evaluation.scenarioId !== body.scenarioId) {
      return Response.json(
        {
          ok: false,
          error: `Evaluation belongs to ${body.evaluation.scenarioId}, not ${body.scenarioId}`,
        },
        { status: 400 },
      )
    }
    const deck = generateCPSFSRSDeck(body.scenarioId, body.evaluation)
    return Response.json({
      ok: true,
      scenarioId: scenario.id,
      deck,
    })
  }

  return Response.json({ ok: false, error: 'Unknown action' }, { status: 400 })
})
