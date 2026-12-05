import { describe, expect, it } from 'vitest'
import * as core from '../src/index'
import * as analogy from '../src/analogy'
import * as anchored from '../src/anchored'
import * as argumentation from '../src/argumentation'
import * as contrasting from '../src/contrasting'
import * as skills from '../src/skills'
import * as systemDynamics from '../src/system-dynamics'

/**
 * TD-02 structural contract: every /cognitive/* route's input schema is
 * exported from @learning-hub/core so server, MCP and CLI share a single
 * source of truth (docs/tech-debt.md TD-02).
 *
 * This test pins the exported schema names per domain — if a schema is
 * removed from core, the hosts lose their shared contract and this test
 * fails with an actionable message.
 *
 * Where the name is looked up: #3012 took six engines off the root barrel
 * (system-dynamics, analogy, skills, argumentation, anchored, contrasting).
 * Server, MCP and CLI import those schemas from the engine's own subpath
 * (@learning-hub/core/<domain>), never from the root, so for those six
 * domains the contract is checked on that subpath. Every other domain is
 * still checked on the root.
 */
const subpathSurfaces: Record<string, Record<string, unknown>> = {
  'system-dynamics': systemDynamics,
  analogy,
  skills,
  argumentation,
  anchored,
  contrasting,
}

const surfaceFor = (domain: string): Record<string, unknown> =>
  subpathSurfaces[domain] ?? (core as Record<string, unknown>)

describe('TD-02 contract schemas exported from core', () => {
  const requiredSchemas: [string, string][] = [
    // system-dynamics
    ['systemDynamicsSimulateInputSchema', 'system-dynamics'],
    ['systemDynamicsEvaluateInputSchema', 'system-dynamics'],
    ['systemDynamicsDeckInputSchema', 'system-dynamics'],
    // difficulty-audit
    ['difficultyAuditInputSchema', 'difficulty-audit'],
    // analogy
    ['structureMappingAttemptSchema', 'analogy'],
    ['analogyEvaluateInputSchema', 'analogy'],
    // flexibility
    ['crissCrossStepAttemptSchema', 'flexibility'],
    ['flexibilityEvaluateInputSchema', 'flexibility'],
    // interactivity
    ['interactivityAnalysisInputSchema', 'interactivity'],
    // equilibrium
    ['equilibriumSessionStateSchema', 'equilibrium'],
    ['equilibriumEvaluateInputSchema', 'equilibrium'],
    // causal
    ['counterfactualQueryInputSchema', 'causal'],
    // skills
    ['skillsAuditInputSchema', 'skills'],
    ['skillsRunInputSchema', 'skills'],
    ['skillsCatalogQuerySchema', 'skills'],
    // epistemic
    ['epistemicAnalyzeInputSchema', 'epistemic'],
    // srl
    ['srlEvaluateInputSchema', 'srl'],
    // threshold
    ['liminalEvaluateInputSchema', 'threshold'],
    // successive-relearning
    ['relearningSavingsInputSchema', 'successive-relearning'],
    // cer
    ['cerCounterInputSchema', 'argumentation'],
    ['cerDeckInputSchema', 'argumentation'],
    // anchored
    ['anchoredSensitivityInputSchema', 'anchored'],
    ['anchoredDeckInputSchema', 'anchored'],
    // contrasting
    ['contrastingDeckInputSchema', 'contrasting'],
    // collaborative
    ['collaborativePartnerInputSchema', 'collaborative'],
    ['collaborativeDeckInputSchema', 'collaborative'],
    // generation
    ['generationChallengeInputSchema', 'generation'],
    // invariance
    ['invarianceAttemptSchema', 'interleaving'],
    ['invariancePlanQuerySchema', 'interleaving'],
    // pre-existing (PR #81 + earlier)
    ['generationTrialInputSchema', 'generation'],
    ['PaasMentalEffortInputSchema', 'interactivity'],
    ['judgmentOfLearningSchema', 'metacognition'],
    ['selfReportedBehaviorSchema', 'difficulty-audit'],
    ['sleepProfileSchema', 'tmr'],
  ]

  it.each(requiredSchemas)('%s is exported from core (%s)', (name, domain) => {
    expect(
      surfaceFor(domain),
      `${name} must be exported from @learning-hub/core (used by server routes.ts, MCP tools, and CLI for the ${domain} domain)`,
    ).toHaveProperty(name)
  })

  it('exports at least 30 cognitive route input schemas', () => {
    const exported = requiredSchemas.filter(
      ([name, domain]) => typeof surfaceFor(domain)[name] !== 'undefined',
    )
    expect(exported.length).toBeGreaterThanOrEqual(30)
  })
})
