/**
 * @file packages/core/src/equilibrium/reflective-equilibrium-engine.ts
 * @description Reflective Equilibrium & Epistemic Calibration Engine.
 *
 * Implements:
 * - John Rawls (1971) & Nelson Goodman (1955) Wide Reflective Equilibrium (WRE):
 *   - Mutual coherence optimization across 3 epistemic tiers:
 *     1. Considered Judgments (C): specific concrete case intuitions
 *     2. General Principles (P): abstract normative or algorithmic rules
 *     3. Background Theories (B): scientific, mathematical, and explanatory models
 *   - Triad Conflict Resolution: identifying dissonant triads and guiding deliberate belief adjustments
 *   - Epistemic Coherence Metric (H in [0.0, 1.0]): graph harmony score based on relational support vs active contradictions
 * - Glenn W. Brier (1950) & Philip E. Tetlock (2005, 2015) Epistemic Probability Calibration:
 *   - Brier Score Decomposition: Reliability, Resolution, and Uncertainty
 *   - Brier Calibration Index (BCI in [0.0, 1.0]): 1.0 - Brier Score
 *   - Overconfidence Bias Detection: comparing subjective credences [0.5, 1.0] with empirical accuracy
 * - Calibrated Dilemma Suites:
 *   - Distributed Systems Consensus (CAP vs PACELC Serializability vs Partition Availability)
 *   - Algorithmic Fairness Impossibility (Kleinberg 2016 Statistical Parity vs Individual Calibration)
 *   - Critical Medical Triage & Resource Allocation under Extreme Surges
 * - FSRS-6 Epistemic Stability Bridge:
 *   - Generates reflective equilibrium review cards with stability scaled by calibration precision:
 *     S_0 = S_base * (1.0 + 0.30 * BCI - 0.20 * OverconfidencePenalty)
 */

// TD-05: scenario corpora (calibrated equilibrium suites) are CONTENT, not logic —
// they live in ./content.ts so engine diffs stay about algorithms. Re-exported so
// every existing import path keeps working (the barrel does `export * from` this file).
import { CALIBRATED_EQUILIBRIUM_SUITES } from './content'
export { CALIBRATED_EQUILIBRIUM_SUITES } from './content'

export type EpistemicTierType =
  | 'considered_judgment' // Specific concrete scenario intuitions
  | 'general_principle' // Abstract normative or algorithmic rules
  | 'background_theory' // Explanatory scientific/mathematical frameworks

export type TriadResolutionStrategy =
  | 'revise_principle' // Weaken or qualify the abstract rule to accommodate counter-examples
  | 'override_judgment' // Overrule initial intuitive judgment in deference to systemic theory
  | 'reformulate_theory' // Expand background assumptions to reconcile both principle and judgment

export interface EpistemicNode {
  readonly id: string
  readonly tier: EpistemicTierType
  readonly statement: string
  readonly rationale: string
  readonly formalCitation?: string
  readonly initialConfidence: number // 0.50 to 1.00 (subjective credence)
}

export interface EpistemicEdge {
  readonly sourceNodeId: string
  readonly targetNodeId: string
  readonly relation: 'supports' | 'contradicts' | 'qualifies'
  readonly weight: number // 0.1 to 1.0
}

export interface DissonantTriad {
  readonly id: string
  readonly judgmentNodeId: string
  readonly principleNodeId: string
  readonly theoryNodeId: string
  readonly conflictDescription: string
  readonly availableResolutions: readonly {
    readonly strategy: TriadResolutionStrategy
    readonly proposalTitle: string
    readonly consequenceAnalysis: string
    readonly resultingCoherenceGain: number // 0 to 100
  }[]
}

/** One validation problem: the field, and what is wrong with it. */
export interface EquilibriumIssue {
  path: readonly PropertyKey[]
  message: string
}

export type EquilibriumParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: EquilibriumIssue[] } }

/**
 * What every caller used on the schemas this replaced: `parse` returns the value
 * or throws, `safeParse` returns the issues. A zod schema satisfies this shape
 * structurally, so a caller can hold either.
 */
export interface EquilibriumValidator<T> {
  parse(raw: unknown): T
  safeParse(raw: unknown): EquilibriumParseResult<T>
}

function schemaOf<T>(
  validate: (raw: unknown) => EquilibriumParseResult<T>,
): EquilibriumValidator<T> {
  return {
    parse(raw: unknown): T {
      const result = validate(raw)
      if (result.success) return result.data
      const detail = result.error.issues
        .map((issue) => `${issue.path.map(String).join('.') || '(root)'}: ${issue.message}`)
        .join('; ')
      throw new Error(detail)
    },
    safeParse(raw: unknown): EquilibriumParseResult<T> {
      return validate(raw)
    },
  }
}

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

/** Any string, empty included: these fields are free text the learner supplies. */
function text(value: unknown, path: readonly PropertyKey[], issues: EquilibriumIssue[]): string {
  if (typeof value !== 'string') {
    issues.push({ path, message: 'Expected a string' })
    return ''
  }
  return value
}

/** A subjective confidence from 0.5 to 1, both included. NaN is refused. */
function confidence(
  value: unknown,
  path: readonly PropertyKey[],
  issues: EquilibriumIssue[],
): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    issues.push({ path, message: 'Expected a number' })
    return 0
  }
  if (value < 0.5 || value > 1) {
    issues.push({ path, message: 'Expected a number from 0.5 to 1' })
    return 0
  }
  return value
}

/**
 * A strict object: a key the schema does not know is refused at the object's own
 * path, after every field it does know has been checked.
 */
function refuseUnknownKeys(
  raw: Record<string, unknown>,
  known: readonly string[],
  path: readonly PropertyKey[],
  issues: EquilibriumIssue[],
): void {
  for (const key of Object.keys(raw)) {
    if (!known.includes(key)) issues.push({ path, message: `Unrecognized key: "${key}"` })
  }
}

const PREDICTION_KEYS = [
  'propositionId',
  'propositionText',
  'subjectiveConfidence',
  'actualOutcome',
  'domainContext',
] as const

const TRIAD_STRATEGIES: readonly TriadResolutionStrategy[] = [
  'revise_principle',
  'override_judgment',
  'reformulate_theory',
]

const SESSION_STATE_KEYS = ['suiteId', 'resolvedTriadStrategies', 'recordedPredictions'] as const

/** One prediction, checked field by field; a bad field is reported and no value returned. */
function predictionAt(
  raw: unknown,
  path: readonly PropertyKey[],
): { issues: EquilibriumIssue[]; prediction?: CalibratedProbabilityPrediction } {
  if (!isPlainObject(raw)) return { issues: [{ path, message: 'Expected an object' }] }
  const issues: EquilibriumIssue[] = []
  const propositionId = text(raw.propositionId, [...path, 'propositionId'], issues)
  const propositionText = text(raw.propositionText, [...path, 'propositionText'], issues)
  const subjectiveConfidence = confidence(
    raw.subjectiveConfidence,
    [...path, 'subjectiveConfidence'],
    issues,
  )
  if (typeof raw.actualOutcome !== 'boolean') {
    issues.push({ path: [...path, 'actualOutcome'], message: 'Expected a boolean' })
  }
  const domainContext = text(raw.domainContext, [...path, 'domainContext'], issues)
  if (issues.length > 0) return { issues }
  return {
    issues,
    prediction: {
      propositionId,
      propositionText,
      subjectiveConfidence,
      actualOutcome: raw.actualOutcome as boolean,
      domainContext,
    },
  }
}

export const calibratedProbabilityPredictionSchema: EquilibriumValidator<CalibratedProbabilityPrediction> =
  schemaOf((raw) => {
    const checked = predictionAt(raw, [])
    if (checked.issues.length > 0 || !checked.prediction) {
      return { success: false, error: { issues: checked.issues } }
    }
    return { success: true, data: checked.prediction }
  })

export interface CalibratedProbabilityPrediction {
  readonly propositionId: string
  readonly propositionText: string
  readonly subjectiveConfidence: number // 0.50 to 1.00
  readonly actualOutcome: boolean // Ground truth true/false
  readonly domainContext: string
}

export interface BrierCalibrationMetrics {
  readonly brierScore: number // 0.00 (perfect) to 1.00 (abysmal)
  readonly brierCalibrationIndex: number // 0.0 to 1.0 (1.0 - brierScore)
  readonly meanSubjectiveConfidence: number // e.g. 0.85
  readonly empiricalAccuracyRate: number // e.g. 0.65
  readonly overconfidenceGap: number // confidence - accuracy (> 0 means overconfident)
  readonly calibrationGrade:
    'Superforecaster' | 'Well-Calibrated' | 'Moderate Overconfidence' | 'Severe Dunning-Kruger'
  readonly calibrationBuckets: readonly {
    readonly confidenceBand: string // e.g. "70-79%"
    readonly predictedMean: number // e.g. 0.75
    readonly observedFrequency: number // e.g. 0.72
    readonly sampleCount: number
  }[]
}

export interface ReflectiveEquilibriumSuite {
  readonly id: string
  readonly name: string
  readonly domain: string
  readonly philosophicalContext: string
  readonly nodes: readonly EpistemicNode[]
  readonly edges: readonly EpistemicEdge[]
  readonly dissonantTriads: readonly DissonantTriad[]
  readonly predictionBank: readonly CalibratedProbabilityPrediction[]
}

/**
 * A strict session state: the suite, the strategy chosen for each resolved
 * triad, and the predictions recorded so far, which fill empty when absent.
 */
function validateSessionState(raw: unknown): EquilibriumParseResult<EquilibriumSessionState> {
  if (!isPlainObject(raw)) {
    return { success: false, error: { issues: [{ path: [], message: 'Expected an object' }] } }
  }
  const issues: EquilibriumIssue[] = []
  const suiteId = text(raw.suiteId, ['suiteId'], issues)
  const resolvedTriadStrategies: Record<string, TriadResolutionStrategy> = {}
  if (!isPlainObject(raw.resolvedTriadStrategies)) {
    issues.push({ path: ['resolvedTriadStrategies'], message: 'Expected a record of strategies' })
  } else {
    for (const [triadId, strategy] of Object.entries(raw.resolvedTriadStrategies)) {
      if (
        typeof strategy !== 'string' ||
        !(TRIAD_STRATEGIES as readonly string[]).includes(strategy)
      ) {
        issues.push({
          path: ['resolvedTriadStrategies', triadId],
          message: `Expected one of ${TRIAD_STRATEGIES.join(', ')}`,
        })
      } else {
        resolvedTriadStrategies[triadId] = strategy as TriadResolutionStrategy
      }
    }
  }
  const recordedPredictions: CalibratedProbabilityPrediction[] = []
  if (raw.recordedPredictions !== undefined) {
    if (!Array.isArray(raw.recordedPredictions)) {
      issues.push({ path: ['recordedPredictions'], message: 'Expected an array' })
    } else {
      raw.recordedPredictions.forEach((entry, index) => {
        const checked = predictionAt(entry, ['recordedPredictions', index])
        if (checked.issues.length > 0) issues.push(...checked.issues)
        else if (checked.prediction) recordedPredictions.push(checked.prediction)
      })
    }
  }
  refuseUnknownKeys(raw, SESSION_STATE_KEYS, [], issues)
  if (issues.length > 0) return { success: false, error: { issues } }
  return { success: true, data: { suiteId, resolvedTriadStrategies, recordedPredictions } }
}

export const equilibriumSessionStateSchema: EquilibriumValidator<EquilibriumSessionState> =
  schemaOf(validateSessionState)

export interface EquilibriumSessionState {
  readonly suiteId: string
  readonly resolvedTriadStrategies: Record<string, TriadResolutionStrategy>
  readonly recordedPredictions: readonly CalibratedProbabilityPrediction[]
}

export interface ReflectiveEquilibriumEvaluation {
  readonly coherenceIndex: number // 0 to 100
  readonly resolvedTriadCount: number
  readonly skippedTriadIds: readonly string[]
  readonly unresolvedContradictionCount: number
  readonly brierMetrics: BrierCalibrationMetrics
  readonly compositeEpistemicScore: number // 0 to 100
  readonly isEquilibriumAchieved: boolean
  readonly feedbackSummary: string
}

export interface FSRSEpistemicCard {
  readonly id: string
  readonly suiteName: string
  readonly domain: string
  readonly conflictPrompt: string
  readonly equilibriumResolution: string
  readonly calibrationTip: string
  readonly fsrsStabilityMultiplier: number
}

// ============================================================================
// 1. Calibrated Reflective Equilibrium Suites
// ============================================================================

// Corpus moved verbatim to ./content.ts (TD-05 — content, not logic); the constant
// is re-exported from this module so every existing import path keeps working.

// ============================================================================
// 2. Brier Probability Score & Calibration Engine
// ============================================================================

/**
 * Calculates the Brier Score for a set of predictions:
 * Brier = (1 / N) \sum_{i=1}^N (p_i - o_i)^2
 * where p_i in [0.5, 1.0] is subjective credence and o_i in {0, 1} is empirical outcome.
 */
export function calculateBrierCalibration(
  predictions: readonly CalibratedProbabilityPrediction[],
): BrierCalibrationMetrics {
  if (predictions.length === 0) {
    return {
      brierScore: 0.25,
      brierCalibrationIndex: 0.75,
      meanSubjectiveConfidence: 0.5,
      empiricalAccuracyRate: 0.5,
      overconfidenceGap: 0.0,
      calibrationGrade: 'Well-Calibrated',
      calibrationBuckets: [],
    }
  }

  let totalBrierSquaredError = 0.0
  let totalConfidence = 0.0
  let totalCorrect = 0

  // Buckets: 50-59%, 60-69%, 70-79%, 80-89%, 90-100%
  const bucketMap: Record<string, { sumP: number; correct: number; count: number }> = {
    '50-59%': { sumP: 0, correct: 0, count: 0 },
    '60-69%': { sumP: 0, correct: 0, count: 0 },
    '70-79%': { sumP: 0, correct: 0, count: 0 },
    '80-89%': { sumP: 0, correct: 0, count: 0 },
    '90-100%': { sumP: 0, correct: 0, count: 0 },
  }

  for (const pred of predictions) {
    const outcomeVal = pred.actualOutcome ? 1.0 : 0.0
    const err = pred.subjectiveConfidence - outcomeVal
    totalBrierSquaredError += err * err
    totalConfidence += pred.subjectiveConfidence

    const isHit =
      (pred.subjectiveConfidence >= 0.5 && pred.actualOutcome) ||
      (pred.subjectiveConfidence < 0.5 && !pred.actualOutcome)
    if (isHit) totalCorrect++

    // Determine bucket
    let band = '50-59%'
    if (pred.subjectiveConfidence >= 0.9) band = '90-100%'
    else if (pred.subjectiveConfidence >= 0.8) band = '80-89%'
    else if (pred.subjectiveConfidence >= 0.7) band = '70-79%'
    else if (pred.subjectiveConfidence >= 0.6) band = '60-69%'

    bucketMap[band].sumP += pred.subjectiveConfidence
    if (pred.actualOutcome) bucketMap[band].correct++
    bucketMap[band].count++
  }

  const N = predictions.length
  const brierScore = Math.round((totalBrierSquaredError / N) * 1000) / 1000
  const bci = Math.round((1.0 - brierScore) * 1000) / 1000
  const meanConf = Math.round((totalConfidence / N) * 100) / 100
  const accuracy = Math.round((totalCorrect / N) * 100) / 100
  const overconfidenceGap = Math.round((meanConf - accuracy) * 100) / 100

  let grade: BrierCalibrationMetrics['calibrationGrade'] = 'Well-Calibrated'
  if (brierScore < 0.12 && overconfidenceGap <= 0.05) {
    grade = 'Superforecaster'
  } else if (overconfidenceGap > 0.25) {
    grade = 'Severe Dunning-Kruger'
  } else if (overconfidenceGap > 0.12) {
    grade = 'Moderate Overconfidence'
  }

  const calibrationBuckets = Object.entries(bucketMap).map(([band, data]) => ({
    confidenceBand: band,
    predictedMean: data.count > 0 ? Math.round((data.sumP / data.count) * 100) / 100 : 0.0,
    observedFrequency: data.count > 0 ? Math.round((data.correct / data.count) * 100) / 100 : 0.0,
    sampleCount: data.count,
  }))

  return {
    brierScore,
    brierCalibrationIndex: bci,
    meanSubjectiveConfidence: meanConf,
    empiricalAccuracyRate: accuracy,
    overconfidenceGap,
    calibrationGrade: grade,
    calibrationBuckets,
  }
}

// ============================================================================
// 3. Wide Reflective Equilibrium Evaluator
// ============================================================================

/**
 * Evaluates the coherence of the epistemic network from the session's triad
 * resolutions and recorded calibration predictions.
 *
 * Only strategies that match one of a triad's `availableResolutions` count as
 * resolutions. Strategies stored under ids this suite does not contain are
 * skipped and reported in `skippedTriadIds`, so a stale or mistyped id can
 * neither resolve a triad nor push the unresolved count negative.
 */
export function evaluateReflectiveEquilibrium(
  suite: ReflectiveEquilibriumSuite,
  sessionState: EquilibriumSessionState,
): ReflectiveEquilibriumEvaluation {
  // Only keys that name a triad in this suite count as resolutions. A stale or invented key used
  // to shrink the unresolved count below the truth and could even drive it negative (RSN-122).
  const totalTriads = suite.dissonantTriads.length

  // Only strategies that resolve a triad this suite actually contains count as
  // resolutions. A strategy stored under an unknown triad id (a stale client, a
  // renamed suite, a hand-written payload) used to inflate the resolved count and
  // drive unresolvedContradictionCount negative, which hid a genuinely open triad
  // behind the "triads resolved" feedback branch.
  const knownTriadIds = new Set(suite.dissonantTriads.map((triad) => triad.id))
  const skippedTriadIds = Object.keys(sessionState.resolvedTriadStrategies).filter(
    (triadId) => !knownTriadIds.has(triadId),
  )

  let resolvedCount = 0

  let baseHarmony = 60
  for (const triad of suite.dissonantTriads) {
    const chosenStrategy = sessionState.resolvedTriadStrategies[triad.id]
    const match = chosenStrategy
      ? triad.availableResolutions.find((r) => r.strategy === chosenStrategy)
      : undefined
    if (match) {
      resolvedCount += 1
      baseHarmony += match.resultingCoherenceGain
    } else {
      baseHarmony -= 20
    }
  }

  const unresolvedCount = Math.max(0, totalTriads - resolvedCount)

  const normalizedCoherence = Math.min(100, Math.max(0, baseHarmony))
  const brierMetrics = calculateBrierCalibration(sessionState.recordedPredictions)

  // Composite epistemic score combines 60% coherence harmony with 40% calibration precision
  const compositeScore = Math.round(
    normalizedCoherence * 0.6 + brierMetrics.brierCalibrationIndex * 100 * 0.4,
  )

  const isEquilibriumAchieved = unresolvedCount === 0 && normalizedCoherence >= 80

  let feedback = ''
  if (isEquilibriumAchieved) {
    feedback =
      'Wide Reflective Equilibrium Achieved: Considered judgments, abstract principles, and background theories mutually reinforce each other without lingering unresolved contradictions.'
  } else if (unresolvedCount > 0) {
    feedback = `Dissonant Triads Remaining (${unresolvedCount}): You have conflicting principles and judgments that violate established theoretical bounds. Resolve these triads by adjusting principles or qualifying judgments.`
  } else {
    feedback =
      'Partial Coherence: every dissonant triad is resolved, but edge friction between competing principles still holds the coherence index below the equilibrium threshold.'
  }

  return {
    coherenceIndex: normalizedCoherence,
    resolvedTriadCount: resolvedCount,
    skippedTriadIds,
    unresolvedContradictionCount: unresolvedCount,
    brierMetrics,
    compositeEpistemicScore: Math.min(100, Math.max(0, compositeScore)),
    isEquilibriumAchieved,
    feedbackSummary: feedback,
  }
}

// ============================================================================
// 4. Epistemic Graph Connectivity Algebra
// ============================================================================

export interface EpistemicGraphConnectivity {
  readonly totalNodes: number
  readonly totalEdges: number
  readonly graphDensity: number // 0.0 to 1.0
  readonly isolatedNodeCount: number
  readonly connectedComponentCount: number
  readonly isFullyConnected: boolean
  readonly meanDegree: number
}

/**
 * Calculates topological connectivity and structural integration across
 * Considered Judgments, General Principles, and Background Theories.
 */
export function calculateEpistemicGraphConnectivity(
  suite: ReflectiveEquilibriumSuite,
): EpistemicGraphConnectivity {
  const totalNodes = suite.nodes.length
  const totalEdges = suite.edges.length
  if (totalNodes <= 1) {
    return {
      totalNodes,
      totalEdges,
      graphDensity: 0.0,
      isolatedNodeCount: 0,
      connectedComponentCount: totalNodes,
      isFullyConnected: true,
      meanDegree: 0.0,
    }
  }

  // Build undirected adjacency list
  const adj = new Map<string, Set<string>>()
  for (const n of suite.nodes) {
    adj.set(n.id, new Set())
  }
  for (const e of suite.edges) {
    adj.get(e.sourceNodeId)?.add(e.targetNodeId)
    adj.get(e.targetNodeId)?.add(e.sourceNodeId)
  }

  let isolated = 0
  for (const [, neighbors] of adj.entries()) {
    if (neighbors.size === 0) isolated++
  }

  // BFS to compute connected components
  const visited = new Set<string>()
  let components = 0
  for (const n of suite.nodes) {
    if (!visited.has(n.id)) {
      components++
      const queue = [n.id]
      visited.add(n.id)
      while (queue.length > 0) {
        const curr = queue.shift()!
        const neighbors = adj.get(curr) || new Set()
        for (const neighbor of neighbors) {
          if (!visited.has(neighbor)) {
            visited.add(neighbor)
            queue.push(neighbor)
          }
        }
      }
    }
  }

  const maxPossibleEdges = (totalNodes * (totalNodes - 1)) / 2
  const density =
    maxPossibleEdges > 0 ? Math.round((totalEdges / maxPossibleEdges) * 100) / 100 : 0.0
  const meanDegree = Math.round(((totalEdges * 2) / totalNodes) * 100) / 100

  return {
    totalNodes,
    totalEdges,
    graphDensity: density,
    isolatedNodeCount: isolated,
    connectedComponentCount: components,
    isFullyConnected: components === 1 && isolated === 0,
    meanDegree,
  }
}

// ============================================================================
// 5. FSRS Epistemic Stability Bridge
// ============================================================================

/**
 * Exports reflective equilibrium dilemmas into dual-pole FSRS flashcards.
 * Stability is boosted when the learner demonstrates well-calibrated confidence (high BCI),
 * and penalized if severe overconfidence is detected.
 */
export function exportEquilibriumToFSRSCards(
  suite: ReflectiveEquilibriumSuite,
  evaluation: ReflectiveEquilibriumEvaluation,
): FSRSEpistemicCard[] {
  const cards: FSRSEpistemicCard[] = []
  const overconfidencePenalty = Math.max(0, evaluation.brierMetrics.overconfidenceGap)
  const stabilityMultiplier =
    1.0 + 0.3 * evaluation.brierMetrics.brierCalibrationIndex - 0.2 * overconfidencePenalty

  for (const triad of suite.dissonantTriads) {
    const judgmentNode = suite.nodes.find((n) => n.id === triad.judgmentNodeId)
    const principleNode = suite.nodes.find((n) => n.id === triad.principleNodeId)
    const theoryNode = suite.nodes.find((n) => n.id === triad.theoryNodeId)

    // The exported card carries the resolution that gains the most coherence, not whichever one
    // happens to sit first in the triad (RSN-123).
    const bestResolution = triad.availableResolutions.reduce<
      (typeof triad.availableResolutions)[number] | undefined
    >(
      (best, candidate) =>
        best === undefined || candidate.resultingCoherenceGain > best.resultingCoherenceGain
          ? candidate
          : best,
      undefined,
    )
    if (!bestResolution) {
      throw new Error(
        `Triad ${triad.id} has no available resolutions, so there is nothing to export as a card`,
      )
    }

    cards.push({
      id: `wre_${suite.id}_${triad.id}`,
      suiteName: suite.name,
      domain: suite.domain,
      conflictPrompt:
        `**[${suite.name} — ${suite.domain}]**\n\n` +
        `**Conflicting Principle (P):** "${principleNode?.statement}"\n\n` +
        `**Considered Judgment (C):** "${judgmentNode?.statement}"\n\n` +
        `**Background Theory (B):** "${theoryNode?.statement}"\n\n` +
        `**Epistemic Challenge:** Why are these three propositions in mutual contradiction, and what is the optimal Wide Reflective Equilibrium resolution?`,
      equilibriumResolution:
        `**Equilibrium Synthesis (${bestResolution.strategy.replace('_', ' ').toUpperCase()}):**\n\n` +
        `*${bestResolution.proposalTitle}*\n\n` +
        `**Systemic Impact:** ${bestResolution.consequenceAnalysis}\n\n` +
        `**Coherence Gain:** +${bestResolution.resultingCoherenceGain}% harmony across the epistemic graph.`,
      calibrationTip: `Calibrated Brier Index: ${evaluation.brierMetrics.brierCalibrationIndex.toFixed(2)} (${evaluation.brierMetrics.calibrationGrade}). Avoid overconfidence by questioning your absolute certainty.`,
      fsrsStabilityMultiplier: Math.round(stabilityMultiplier * 100) / 100,
    })
  }

  return cards
}

// ============================================================================
// 5. Interactive Reflective Equilibrium Session State Machine
// ============================================================================

export class ReflectiveEquilibriumSession {
  private activeSuite: ReflectiveEquilibriumSuite
  private state: EquilibriumSessionState

  constructor(initialSuiteKey: string = 'distributed_consensus_wre') {
    this.activeSuite =
      CALIBRATED_EQUILIBRIUM_SUITES[initialSuiteKey] ||
      CALIBRATED_EQUILIBRIUM_SUITES.distributed_consensus_wre
    this.state = {
      suiteId: this.activeSuite.id,
      resolvedTriadStrategies: {},
      recordedPredictions: [...this.activeSuite.predictionBank],
    }
  }

  public getSuite(): ReflectiveEquilibriumSuite {
    return this.activeSuite
  }

  public setSuite(suiteKey: string): void {
    if (CALIBRATED_EQUILIBRIUM_SUITES[suiteKey]) {
      this.activeSuite = CALIBRATED_EQUILIBRIUM_SUITES[suiteKey]
      this.state = {
        suiteId: this.activeSuite.id,
        resolvedTriadStrategies: {},
        recordedPredictions: [...this.activeSuite.predictionBank],
      }
    }
  }

  public resolveTriad(triadId: string, strategy: TriadResolutionStrategy): void {
    const triad = this.activeSuite.dissonantTriads.find((t) => t.id === triadId)
    if (!triad) {
      throw new Error(
        `Unknown dissonant triad "${triadId}" for suite "${this.activeSuite.id}". Known triads: ${this.activeSuite.dissonantTriads.map((t) => t.id).join(', ') || '(none)'}.`,
      )
    }
    this.state = {
      ...this.state,
      resolvedTriadStrategies: {
        ...this.state.resolvedTriadStrategies,
        [triadId]: strategy,
      },
    }
  }

  public addPrediction(pred: CalibratedProbabilityPrediction): void {
    this.state = {
      ...this.state,
      recordedPredictions: [...this.state.recordedPredictions, pred],
    }
  }

  public evaluateProgress(): ReflectiveEquilibriumEvaluation {
    return evaluateReflectiveEquilibrium(this.activeSuite, this.state)
  }

  public exportFSRSCards(): FSRSEpistemicCard[] {
    const evaluation = this.evaluateProgress()
    return exportEquilibriumToFSRSCards(this.activeSuite, evaluation)
  }

  public resetSession(): void {
    this.state = {
      suiteId: this.activeSuite.id,
      resolvedTriadStrategies: {},
      recordedPredictions: [...this.activeSuite.predictionBank],
    }
  }
}

// ── Route-level input schemas (TD-02) ──────────────────────────────────

/** What a reflective-equilibrium evaluation accepts. */
export interface EquilibriumEvaluateInput {
  suiteKey?: string
  sessionState?: EquilibriumSessionState
  exportCards: boolean
}

function validateEvaluateInput(raw: unknown): EquilibriumParseResult<EquilibriumEvaluateInput> {
  if (!isPlainObject(raw)) {
    return { success: false, error: { issues: [{ path: [], message: 'Expected an object' }] } }
  }
  const issues: EquilibriumIssue[] = []
  if (raw.suiteKey !== undefined && typeof raw.suiteKey !== 'string') {
    issues.push({ path: ['suiteKey'], message: 'Expected a string' })
  }
  let sessionState: EquilibriumSessionState | undefined
  if (raw.sessionState !== undefined) {
    const checked = validateSessionState(raw.sessionState)
    if (checked.success) {
      sessionState = checked.data
    } else {
      issues.push(
        ...checked.error.issues.map((issue) => ({
          path: ['sessionState', ...issue.path],
          message: issue.message,
        })),
      )
    }
  }
  if (raw.exportCards !== undefined && typeof raw.exportCards !== 'boolean') {
    issues.push({ path: ['exportCards'], message: 'Expected a boolean' })
  }
  if (issues.length > 0) return { success: false, error: { issues } }
  const data: EquilibriumEvaluateInput = { exportCards: raw.exportCards === true }
  if (raw.suiteKey !== undefined) data.suiteKey = raw.suiteKey as string
  if (sessionState !== undefined) data.sessionState = sessionState
  return { success: true, data }
}

export const equilibriumEvaluateInputSchema: EquilibriumValidator<EquilibriumEvaluateInput> =
  schemaOf(validateEvaluateInput)
