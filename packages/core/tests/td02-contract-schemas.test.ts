import { describe, expect, it } from 'vitest'
import * as root from '../src/index'

/**
 * TD-02 structural contract: every /cognitive/* route's input schema is
 * exported from @learning-hub/core so server, MCP and CLI share a single
 * source of truth (docs/tech-debt.md TD-02).
 *
 * "Exported from core" means reachable from one of the entries the package
 * publishes, not only from the root barrel. #3012 (`perf(core): stop the barrel
 * re-exporting nineteen feature engines`) took nineteen engines off the barrel
 * to keep 646,820 B out of every route that imports it, and moved the hosts to
 * the deep subpath the package already publishes (`./*` -> `./src/*.ts`). This
 * test follows each schema to the entry its hosts import it from, and still
 * fails when a schema is removed from core altogether: the contract is that the
 * hosts share one definition, not that the barrel carries it.
 *
 * This test pins the exported schema names per domain — if a schema is
 * removed from core, the hosts lose their shared contract and this test
 * fails with an actionable message.
 */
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

  /**
   * The deep entry each domain publishes, for the engines #3012 took off the
   * barrel. A domain that is not listed here is reached through the barrel.
   */
  const domainEntries: Record<string, () => Promise<Record<string, unknown>>> = {
    analogy: () => import('../src/analogy'),
    anchored: () => import('../src/anchored'),
    argumentation: () => import('../src/argumentation'),
    contrasting: () => import('../src/contrasting'),
    skills: () => import('../src/skills'),
    'system-dynamics': () => import('../src/system-dynamics'),
  }

  const barrel = root as unknown as Record<string, unknown>

  const reachable = async (name: string, domain: string): Promise<boolean> => {
    if (typeof barrel[name] !== 'undefined') return true
    const entry = domainEntries[domain]
    if (!entry) return false
    return typeof (await entry())[name] !== 'undefined'
  }

  it.each(requiredSchemas)('%s is exported from core (%s)', async (name, domain) => {
    expect(
      await reachable(name, domain),
      `${name} must be exported from @learning-hub/core (used by server routes.ts, MCP tools, and CLI for the ${domain} domain)`,
    ).toBe(true)
  })

  it('exports at least 30 cognitive route input schemas', async () => {
    const exported: string[] = []
    for (const [name, domain] of requiredSchemas) {
      if (await reachable(name, domain)) exported.push(name)
    }
    expect(exported.length).toBeGreaterThanOrEqual(30)
  })
})
