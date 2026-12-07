/**
 * Learning HUB — Successive Relearning & Ebbinghaus Savings Engine
 *
 * Research Foundations:
 * 1. Rawson & Dunlosky (2011, 2012) — "Optimizing schedules of retrieval practice
 *    for durable and efficient learning: How much is enough?" Journal of Experimental
 *    Psychology: General.
 *    Combines within-session retrieval practice to a specified criterion (e.g., 1 or 2
 *    correct recalls) with distributed relearning sessions spaced across intervals.
 * 2. Dunlosky, Rawson, Marsh, Nathan, & Willingham (2013) — "Improving Students'
 *    Learning With Effective Learning Techniques", Psychological Science in the Public Interest.
 *    Rated Successive Relearning with the highest possible utility (effect sizes d > 1.5).
 * 3. Hermann Ebbinghaus (1885) — "Memory: A Contribution to Experimental Psychology".
 *    Savings Method: quantifying the percentage reduction in trials/time required to relearn
 *    a target domain compared to initial mastery: Savings = (T_initial - T_relearn) / T_initial.
 * 4. Nelson & Leonesio (1988) — Allocation of Study Time & the Criterion-Dropout Protocol.
 */


export type { RelearningItem, RelearningPlan, RelearningSavingsInput, SessionRecord, TrialInput } from './successive-relearning-engine.schema'

// ── Canonical Constants ──────────────────────────────────────────────────────

/** Default within-session criterion: 1 verification recall after a mistake. */
export const DEFAULT_SR_CRITERION = 1

/** Optimal deliberate criterion from Rawson & Dunlosky (2012): 2 consecutive correct recalls. */
export const OPTIMAL_SR_CRITERION = 2

/** Max sane criterion (the studies use 3–4; beyond 4 yields diminishing returns). */
export const MAX_SR_CRITERION = 4

/** Canonical Rawson & Dunlosky spaced relearning interval schedule (in days). */
export const CANONICAL_RELEARNING_SCHEDULE_DAYS = [1, 3, 7, 16, 35] as const

/** Baseline forgetting decay constant (lambda_0) for unreinforced declarative memories. */
export const BASELINE_FORGETTING_LAMBDA = 0.12

// ── Zod Schemas ─────────────────────────────────────────────────────────────










export interface SessionQueueState {
  activeQueueItemIds: string[]
  completedItemIds: string[]
  currentItemId: string | null
  totalTrialsInSession: number
  sessionCriterionPercent: number
}

export interface RelearningAuditReport {
  planId: string
  title: string
  totalItems: number
  currentSessionIndex: number
  allSessionsComplete: boolean
  overallMeanSavingsPercent: number
  currentEstimatedCohortRetention: number
  nextSessionDueInDays: number | null
  highAttritionItems: Array<{
    itemId: string
    prompt: string
    trialsToCriterion: number
    baselineRatio: number
    remediationRecommendation: string
  }>
  ebbinghausSavingsCurve: Array<{
    sessionIndex: number
    nominalIntervalDays: number
    meanTrialsToCriterion: number
    savingsPercent: number
    retentionDecayLambda: number
  }>
  fsrsSyncRecommendations: Array<{
    itemId: string
    calibratedStability: number
    calibratedDifficulty: number
  }>
}

// ── Pure Domain Functions & Mathematical Models ─────────────────────────────

/**
 * Calculates Ebbinghaus Savings Percentage:
 * Savings = max(0, ((initial - relearning) / initial) * 100)
 *
 * Both arguments must be the same measure of the same thing. The result is a ratio, so the unit
 * cancels: `successive-relearning-engine.schema.ts` passes trials to criterion, while
 * `POST /cognitive/relearning/savings` and the CLI's `relearning` command pass seconds of
 * practice. Neither argument is "trials" on its own, and mixing units in one call would produce
 * a number that means nothing (#5849).
 */
export function calculateEbbinghausSavings(initial: number, relearning: number): number {
  if (initial <= 0) return 0
  if (relearning <= 0) return 100
  const savings = ((initial - relearning) / initial) * 100
  return Math.max(0, Math.min(100, Math.round(savings * 10) / 10))
}

/**
 * Calculates decelerated forgetting decay rate (lambda_n) over successive relearning waves:
 * lambda_n = lambda_0 * (1 + alpha * n)^(-beta)
 * Where alpha = 0.45 and beta = 0.85 (Rawson & Dunlosky 2012 power deceleration).
 */
export function calculateDeceleratedLambda(
  sessionIndex: number,
  baseLambda = BASELINE_FORGETTING_LAMBDA,
): number {
  if (sessionIndex <= 0) return baseLambda
  const alpha = 0.45
  const beta = 0.85
  const decelerated = baseLambda * Math.pow(1 + alpha * sessionIndex, -beta)
  return Math.max(0.005, Math.round(decelerated * 10000) / 10000)
}

/**
 * Predicts retention probability R(t) after t days under decay rate lambda:
 * R(t) = exp(-lambda * t)
 */
/**
 * The decay every relearning-savings report describes, so a retention and the FSRS stability beside
 * it are two readings of ONE curve.
 *
 * Three hosts used to pass their own literals — the HTTP route and the MCP tool `0.1` for retention
 * with `0.08` for stability, the CLI `0.08` for both — so the same learner question answered with
 * a different retention depending on which surface asked it, and the route's pair did not describe
 * any single curve: `calibrateFSRSStability` derives days-to-R=0.9 from the lambda it is given.
 */
export const RELEARNING_DECAY_LAMBDA = 0.08

export function predictRetentionAtDays(decayLambda: number, daysElapsed: number): number {
  if (daysElapsed <= 0) return 1.0
  const r = Math.exp(-decayLambda * daysElapsed)
  return Math.max(0, Math.min(1.0, Math.round(r * 1000) / 1000))
}

/**
 * Computes FSRS-calibrated initial stability S_0 (days for R=0.9) from decay rate:
 * S_0 = -ln(0.9) / lambda ~= 0.10536 / lambda
 */
export function calibrateFSRSStability(decayLambda: number): number {
  const lnPointNine = 0.10536051565
  const stability = lnPointNine / Math.max(0.005, decayLambda)
  return Math.round(stability * 10) / 10
}

/**
 * Calibrates FSRS difficulty (1-10 scale) based on trials required to reach initial acquisition criterion.
 */
export function calibrateFSRSDifficulty(initialTrials: number, criterion: number): number {
  // If trials == criterion (zero errors), difficulty is low (2.5)
  // If trials >> criterion, difficulty approaches 9.5
  const excessTrials = Math.max(0, initialTrials - criterion)
  const diff = 2.5 + Math.min(7.0, excessTrials * 1.4)
  return Math.round(diff * 10) / 10
}

/**
 * Initial empty item constructor.
 */

export const CALIBRATED_SUCCESSIVE_SUITES: Record<
  string,
  {
    id: string
    title: string
    domain: string
    description: string
    items: Array<{
      id: string
      prompt: string
      targetAnswer: string
      conceptCluster: string
      mnemonicCue: string
    }>
  }
> = {
  distributed_systems: {
    id: 'distributed_systems',
    title: 'Distributed Consensus & CAP Trade-Offs',
    domain: 'Computer Systems',
    description:
      'Successive relearning cohort targeting distributed systems invariants, Paxos quorum rules, and Raft leader invariants.',
    items: [
      {
        id: 'dist-01',
        prompt:
          'In Raft consensus, what two invariants must be true before a leader commits a log entry from a previous term?',
        targetAnswer:
          'The entry must be stored on a majority of nodes AND the leader must also commit at least one entry from its CURRENT term.',
        conceptCluster: 'Raft Log Replication',
        mnemonicCue: 'Current-Term Stamp Invariant',
      },
      {
        id: 'dist-02',
        prompt:
          'Why does Paxos require quorums to intersect in at least one node across Phase 1 (Prepare/Promise) and Phase 2 (Accept/Accepted)?',
        targetAnswer:
          'Pigeonhole principle ensures any successful accept quorum shares at least one node with any prepare quorum, guaranteeing that highest-numbered accepted proposals are discovered.',
        conceptCluster: 'Paxos Quorum Mechanics',
        mnemonicCue: 'Pigeonhole Quorum Overlap',
      },
      {
        id: 'dist-03',
        prompt:
          'Under the FLP Impossibility Theorem (Fischer, Lynch, Paterson 1985), what exact condition prevents deterministic consensus?',
        targetAnswer:
          'Consensus is impossible in an asynchronous network if even a single node can fail silently by stopping (crash fault).',
        conceptCluster: 'Consensus Impossibility',
        mnemonicCue: 'FLP = Asynchronous + Single Crash',
      },
      {
        id: 'dist-04',
        prompt:
          'In vector clocks, if node A has clock [2, 1] and node B has clock [1, 2], what is their causal ordering relationship?',
        targetAnswer:
          'Neither dominates the other; the events are concurrent (conflict requiring domain resolution or CRDT).',
        conceptCluster: 'Causal Ordering',
        mnemonicCue: 'Bidirectional Divergence = Concurrency',
      },
    ],
  },
  biochemistry_metabolism: {
    id: 'biochemistry_metabolism',
    title: 'Cellular Respiration & Enzyme Kinetics',
    domain: 'Molecular Biology',
    description:
      'Successive relearning cohort mastering Michaelis-Menten kinetics, Krebs cycle regulation, and chemiosmotic coupling.',
    items: [
      {
        id: 'bio-01',
        prompt:
          'How does a competitive inhibitor alter the Lineweaver-Burk double reciprocal plot parameters (Vmax and Km)?',
        targetAnswer:
          'Apparent Km increases (x-intercept moves closer to zero) while Vmax remains unchanged (y-intercept is invariant).',
        conceptCluster: 'Enzyme Inhibition Kinetics',
        mnemonicCue: 'Competitive = Crosses Y-axis at same point',
      },
      {
        id: 'bio-02',
        prompt:
          'What is the allosteric effect of high intracellular ATP and citrate concentrations on Phosphofructokinase-1 (PFK-1)?',
        targetAnswer:
          'Both ATP and citrate act as negative allosteric inhibitors of PFK-1, halting flux through glycolysis when cellular energy charge is saturated.',
        conceptCluster: 'Glycolytic Regulation',
        mnemonicCue: 'PFK-1 Energy Brake',
      },
      {
        id: 'bio-03',
        prompt:
          'In the mitochondrial electron transport chain, what specific chemical mechanism drives proton translocation across Complex IV?',
        targetAnswer:
          'Reduction of oxygen to water coupled with proton pumping across the inner mitochondrial membrane via the D and K proton pathways.',
        conceptCluster: 'Oxidative Phosphorylation',
        mnemonicCue: 'Complex IV = Oxygen Sink + Proton Pump',
      },
      {
        id: 'bio-04',
        prompt:
          'Why is glycogen phosphorylase inactive in its dephosphorylated "b" state unless elevated 5\'-AMP is present?',
        targetAnswer:
          "5'-AMP serves as an allosteric activator that shifts the unphosphorylated T (tense) state into the active R (relaxed) conformation during rapid energy depletion.",
        conceptCluster: 'Glycogen Breakdown',
        mnemonicCue: 'AMP = Emergency Fuel Signal',
      },
    ],
  },
}

// ── Route-level input schemas (TD-02) ──────────────────────────────────────

