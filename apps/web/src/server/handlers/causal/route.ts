/**
 * @file apps/web/src/server/handlers/causal/route.ts
 * @description Runtime-neutral API handler for Structural Causal Modeling & Counterfactual Simulator.
 *
 * Implements:
 * - GET /api/causal — Retrieves standard educational SCM, diagnostic questions, and default states.
 * - POST /api/causal — Executes Level 2 intervention simulation, Level 3 counterfactual evaluation,
 *                      d-separation analysis, or curriculum bridge.
 *
 * Strictly adheres to AGENTS.md Rule 2 (runtime-neutral, zero node:* imports)
 * and Rule 5 (Zod validation at boundaries).
 */

import { z } from 'zod'
import {
  createStandardEducationSCM,
  simulateIntervention,
  evaluateCounterfactual,
  checkDSeparation,
  evaluateBackdoorAdmissibility,
  getStandardDiagnosticProblems,
  evaluateDiagnosticResponses,
  bridgeCausalToCurriculum,
} from '@learning-hub/core/causal/counterfactual-engine'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const CausalActionSchema = z.object({
  action: z
    .enum([
      'simulate_intervention',
      'evaluate_counterfactual',
      'check_dsep',
      'grade_diagnostics',
      'bridge_curriculum',
    ])
    .optional(),
  interventions: z.record(z.string(), z.number()).optional(),
  evidence: z.record(z.string(), z.number()).optional(),
  targetVariableId: z.string().optional(),
  treatmentVar: z.string().optional(),
  outcomeVar: z.string().optional(),
  conditioningSet: z.array(z.string()).optional(),
  diagnosticResponses: z.record(z.string(), z.string()).optional(),
  baseMastery: z.number().min(0).max(1).optional(),
  causalMasteryScore: z.number().min(0).max(100).optional(),
  ladderLevel: z.enum(['L1_ASSOCIATIONAL', 'L2_INTERVENTIONAL', 'L3_COUNTERFACTUAL']).optional(),
})

/**
 * Unknown variable ids are a client error. The engine treats them as valid and answers with zeros,
 * or with "d-separated" for a variable that is not in the graph, which reads as a real result.
 */
function requireVariables(model: { variables: Record<string, unknown> }, ids: readonly string[]) {
  const unknown = ids.filter((id) => !Object.prototype.hasOwnProperty.call(model.variables, id))
  if (unknown.length > 0) throw new ApiError(400, `Unknown causal variable: ${unknown.join(', ')}`)
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const model = createStandardEducationSCM()
  const problems = getStandardDiagnosticProblems()

  return Response.json({
    model,
    problems,
    defaultBaseline: simulateIntervention(model, {}),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const body = await readJson(req, CausalActionSchema)
  const model = createStandardEducationSCM()

  requireVariables(model, [
    ...Object.keys(body.interventions ?? {}),
    ...Object.keys(body.evidence ?? {}),
    ...(body.targetVariableId ? [body.targetVariableId] : []),
    ...(body.treatmentVar ? [body.treatmentVar] : []),
    ...(body.outcomeVar ? [body.outcomeVar] : []),
    ...(body.conditioningSet ?? []),
  ])
  if (body.diagnosticResponses) {
    const known = new Set(getStandardDiagnosticProblems().map((p) => p.id))
    const unknown = Object.keys(body.diagnosticResponses).filter((id) => !known.has(id))
    if (unknown.length > 0) {
      throw new ApiError(400, `Unknown diagnostic problem: ${unknown.join(', ')}`)
    }
  }

  const action = body.action ?? 'evaluate_counterfactual'
  /** Every input the handler filled in, so a caller can tell a default from a supplied value. */
  const defaultsApplied: string[] = []
  if (body.action === undefined) defaultsApplied.push('action=evaluate_counterfactual')

  if (action === 'simulate_intervention') {
    if (body.interventions === undefined) defaultsApplied.push('interventions={}')
    const interventionalValues = simulateIntervention(model, body.interventions ?? {})
    return Response.json({
      success: true,
      action,
      defaultsApplied,
      interventionalValues,
    })
  }

  if (action === 'evaluate_counterfactual') {
    if (body.evidence === undefined) defaultsApplied.push('evidence=standard-learner')
    if (body.interventions === undefined)
      defaultsApplied.push('interventions=StudyHours-16,SleepRest-80')
    if (body.targetVariableId === undefined) defaultsApplied.push('targetVariableId=ExamScore')
    const result = evaluateCounterfactual(model, {
      modelId: model.id,
      evidence: body.evidence ?? { Aptitude: 50, StudyHours: 6, SleepRest: 50, ExamScore: 52 },
      interventions: body.interventions ?? { StudyHours: 16, SleepRest: 80 },
      targetVariableId: body.targetVariableId ?? 'ExamScore',
    })
    return Response.json({
      success: true,
      action,
      defaultsApplied,
      result,
    })
  }

  if (action === 'check_dsep') {
    if (body.treatmentVar === undefined) defaultsApplied.push('treatmentVar=StudyTechnique')
    if (body.outcomeVar === undefined) defaultsApplied.push('outcomeVar=ExamScore')
    if (body.conditioningSet === undefined) defaultsApplied.push('conditioningSet=[Aptitude]')
    const treatment = body.treatmentVar ?? 'StudyTechnique'
    const outcome = body.outcomeVar ?? 'ExamScore'
    const zSet = body.conditioningSet ?? ['Aptitude']
    const dsep = checkDSeparation(model, treatment, outcome, zSet)
    const backdoor = evaluateBackdoorAdmissibility(model, treatment, outcome, zSet)
    return Response.json({
      success: true,
      action,
      defaultsApplied,
      dsep,
      backdoor,
    })
  }

  if (action === 'grade_diagnostics') {
    if (body.diagnosticResponses === undefined) defaultsApplied.push('diagnosticResponses={}')
    if (body.baseMastery === undefined) defaultsApplied.push('baseMastery=0.75')
    const assessment = evaluateDiagnosticResponses(body.diagnosticResponses ?? {})
    const bridge = bridgeCausalToCurriculum(
      body.baseMastery ?? 0.75,
      assessment.overallMasteryScore,
      assessment.ladderLevelAchieved,
    )
    return Response.json({
      success: true,
      action,
      defaultsApplied,
      assessment,
      bridge,
    })
  }

  // Action: bridge_curriculum
  if (body.baseMastery === undefined) defaultsApplied.push('baseMastery=0.75')
  if (body.causalMasteryScore === undefined) defaultsApplied.push('causalMasteryScore=85')
  if (body.ladderLevel === undefined) defaultsApplied.push('ladderLevel=L3_COUNTERFACTUAL')
  const bridge = bridgeCausalToCurriculum(
    body.baseMastery ?? 0.75,
    body.causalMasteryScore ?? 85,
    body.ladderLevel ?? 'L3_COUNTERFACTUAL',
  )
  return Response.json({
    success: true,
    action,
    defaultsApplied,
    bridge,
  })
})
