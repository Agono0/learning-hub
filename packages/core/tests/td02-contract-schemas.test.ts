import { describe, expect, it } from 'vitest'
import * as core from '../src/index'
import * as analogy from '../src/analogy'
import * as anchored from '../src/anchored'
import * as argumentation from '../src/argumentation'
import * as contrasting from '../src/contrasting'
import * as skills from '../src/skills'
import * as systemDynamics from '../src/system-dynamics'

/**
 * TD-02 structural contract: every /cognitive/* route's input schema is reachable
 * from the entry a host imports, so server, MCP and CLI share a single source of
 * truth (docs/tech-debt.md TD-02).
 *
 * The contract used to say "exported from the package root". #3012 (a42eaa3a6)
 * took six engines off the root barrel so they stop reaching every client graph
 * (646,820 B on each of six routes) and left the package's per-domain entries as
 * the way in: `@learning-hub/core/analogy` resolves through `./*` to
 * `src/analogy.ts`, which re-exports `./analogy/index`. Thirteen of the schemas
 * pinned here live in those six engines, so they no longer resolve from the root.
 *
 * What the hosts actually do, checked before the split was written: nothing
 * imports any of the thirteen from the root. The only two with a consumer are
 * `analogyEvaluateInputSchema` (apps/server/src/routes/cognitive.ts) and
 * `structureMappingAttemptSchema` (apps/mcp/src/tools/cognitive.ts), and both
 * import them from `@learning-hub/core/analogy`. The other eleven have no
 * importer at all; `skillsCatalogQuerySchema`'s one host declares its own inline
 * copy at apps/server/src/routes/advanced.ts:82, which is TD-02's open remainder
 * rather than something this test can hold.
 *
 * So each schema is pinned at the entry a host would import it from, and the
 * count is kept across both surfaces so a domain that loses its whole export
 * surface still fails here. Re-exporting the thirteen from the root instead
 * would put a module edge back into the six engines for no consumer, and the
 * schemas are `z.object(...)` calls at module scope, which a bundler cannot
 * prove side-effect-free.
 */
describe('TD-02 contract schemas reachable from a host entry', () => {
  /** Schemas the package root still carries, pinned at the root. */
  const fromRoot: [string, string][] = [
    // difficulty-audit
    ['difficultyAuditInputSchema', 'difficulty-audit'],
    ['selfReportedBehaviorSchema', 'difficulty-audit'],
    // flexibility
    ['crissCrossStepAttemptSchema', 'flexibility'],
    ['flexibilityEvaluateInputSchema', 'flexibility'],
    // interactivity
    ['interactivityAnalysisInputSchema', 'interactivity'],
    ['PaasMentalEffortInputSchema', 'interactivity'],
    // equilibrium
    ['equilibriumSessionStateSchema', 'equilibrium'],
    ['equilibriumEvaluateInputSchema', 'equilibrium'],
    // causal
    ['counterfactualQueryInputSchema', 'causal'],
    // epistemic
    ['epistemicAnalyzeInputSchema', 'epistemic'],
    // srl
    ['srlEvaluateInputSchema', 'srl'],
    // threshold
    ['liminalEvaluateInputSchema', 'threshold'],
    // successive-relearning
    ['relearningSavingsInputSchema', 'successive-relearning'],
    // collaborative
    ['collaborativePartnerInputSchema', 'collaborative'],
    ['collaborativeDeckInputSchema', 'collaborative'],
    // generation
    ['generationChallengeInputSchema', 'generation'],
    ['generationTrialInputSchema', 'generation'],
    // interleaving
    ['invarianceAttemptSchema', 'interleaving'],
    ['invariancePlanQuerySchema', 'interleaving'],
    // metacognition
    ['judgmentOfLearningSchema', 'metacognition'],
    // tmr
    ['sleepProfileSchema', 'tmr'],
  ]

  /** Schemas the root barrel no longer carries, pinned at their domain entry. */
  const fromSubpath: [string, string, object][] = [
    // system-dynamics
    ['systemDynamicsSimulateInputSchema', 'system-dynamics', systemDynamics],
    ['systemDynamicsEvaluateInputSchema', 'system-dynamics', systemDynamics],
    ['systemDynamicsDeckInputSchema', 'system-dynamics', systemDynamics],
    // analogy
    ['structureMappingAttemptSchema', 'analogy', analogy],
    ['analogyEvaluateInputSchema', 'analogy', analogy],
    // skills
    ['skillsAuditInputSchema', 'skills', skills],
    ['skillsRunInputSchema', 'skills', skills],
    ['skillsCatalogQuerySchema', 'skills', skills],
    // argumentation
    ['cerCounterInputSchema', 'argumentation', argumentation],
    ['cerDeckInputSchema', 'argumentation', argumentation],
    // anchored
    ['anchoredSensitivityInputSchema', 'anchored', anchored],
    ['anchoredDeckInputSchema', 'anchored', anchored],
    // contrasting
    ['contrastingDeckInputSchema', 'contrasting', contrasting],
  ]

  it.each(fromRoot)('%s is exported from the package root (%s)', (name, domain) => {
    expect(
      core,
      `${name} must be exported from @learning-hub/core (used by server routes.ts, MCP tools, and CLI for the ${domain} domain)`,
    ).toHaveProperty(name)
  })

  it.each(fromSubpath)(
    '%s is exported from its domain entry @learning-hub/core/%s',
    (name, domain, surface) => {
      expect(
        surface,
        `${name} must be exported from @learning-hub/core/${domain}: that is the entry the hosts import, and the root barrel has not carried the ${domain} engine since #3012`,
      ).toHaveProperty(name)
    },
  )

  it('keeps at least 30 cognitive route input schemas reachable', () => {
    const reachable = [
      ...fromRoot.map(([name]) => (core as unknown as Record<string, unknown>)[name]),
      ...fromSubpath.map(([name, , surface]) => (surface as Record<string, unknown>)[name]),
    ].filter((schema) => typeof schema !== 'undefined')

    expect(reachable.length).toBeGreaterThanOrEqual(30)
  })
})
