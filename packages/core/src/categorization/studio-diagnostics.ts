/**
 * Categorization studio diagnostics (lane B2, spec folder 29).
 *
 * The module tree under `./` was exported and never called by the studio
 * handler. This file is the one place that turns a learner's submission into
 * the three comparisons the tree offers, plus the map configuration and the
 * enhanced deck, so the studio and the API read the same numbers:
 *
 * - CAT-209: typicality predicted from a probability distribution over
 *   categories (the fuzziness route), reported next to the learner's rating.
 * - CAT-510: the prototype-versus-exemplar comparison with its evidence ratio.
 * - CAT-605: the COVIS dual-system session evaluation.
 * - CAT-707: a two-dimensional map configuration for the set's items.
 * - CAT-809: the six-card calibrated deck.
 *
 * Scale note (CAT-209 rule 4): `predictTypicalityFromProbabilities` labels 7 as
 * extremely typical, while the engine's Rosch scale labels 1 as a very good
 * example. This module reports both, and every field name says which one it is.
 */
import type {
  CategorySet,
  CategorizationSubmission,
  Stimulus,
} from '../prototype-exemplar/prototype-exemplar-engine'
import {
  classifyFuzzinessBand,
  calculateNormalizedFuzziness,
  predictTypicalityFromProbabilities,
  type CategoryMembership,
} from './category-fuzziness'
import {
  classifyWithPrototypeModel,
  comparePrototypeAndExemplarModels,
  computeCategoryPrototype,
  type PrototypeCentroid,
  type PrototypeVsExemplarComparison,
} from './prototype-distance'
import { evaluateCovisSession, type CovisSessionEvaluation } from './covis-dual-system'
import {
  featureVectorsToDissimilarity,
  performMultidimensionalScaling,
  type MdsConfiguration,
} from './multidimensional-scaling'
import {
  generateEnhancedCategorizationDeck,
  type EnhancedCategorizationDeck,
} from './categorization-fsrs'

/** Prototype sensitivity used for the prediction route (Reed 1972, gamma = 3). */
const PREDICTION_GAMMA = 3.0

export interface FuzzinessPrediction {
  stimulusId: string
  label: string
  /** The learner's own category, from the set's answer key. */
  category: string
  /** Predicted typicality in the module's convention: 7 = extremely typical. */
  predictedTypicalityModule: number
  /** The same prediction on Rosch's learner-facing scale: 1 = very good example. */
  predictedRatingRosch: number
  normalizedFuzziness: number
  fuzzinessBand: CategoryMembership['fuzzinessBand']
  /** The learner's 1-7 rating, or null when the item was not rated. */
  learnerRating: number | null
  /** Learner rating minus the Rosch-scale prediction, or null. */
  ratingGap: number | null
}

export interface CategorizationDiagnostics {
  fuzziness: FuzzinessPrediction[]
  /** Null until at least one item has been classified. */
  modelEvidence: PrototypeVsExemplarComparison | null
  /** Null until at least one item has been classified. */
  dualSystem: CovisSessionEvaluation | null
}

export interface CategorizationMapPoint {
  stimulusId: string
  label: string
  category: string
  x: number
  y: number
  classification: string | null
  /** True when the learner classified the item as the set's own category. */
  correct: boolean | null
  rating: number | null
}

export interface CategorizationMap {
  setId: string
  dimensionLabels: string[]
  /** Where the distances came from: the item features, never the learner's grades. */
  source: 'feature-vectors'
  points: CategorizationMapPoint[]
  stress: number
  stressCategory: string
  totalVarianceExplained: number
  iterations: number
  converged: boolean
}

/** Per-category centroids from the set's studied exemplars. */
export function prototypesFor(set: CategorySet): Record<string, PrototypeCentroid> {
  const categories = [...new Set(set.studyItems.map((item) => item.category))]
  const prototypes: Record<string, PrototypeCentroid> = {}
  for (const category of categories) {
    const exemplars = set.studyItems.filter((item) => item.category === category)
    prototypes[category] = computeCategoryPrototype(
      category,
      exemplars.map((item) => item.features),
    )
  }
  return prototypes
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * CAT-209: the fuzziness route to a typicality score, item by item. A crisp
 * distribution (one clear winner) predicts a typical member; a flat one
 * predicts a borderline item.
 */
export function buildFuzzinessPredictions(
  set: CategorySet,
  submission: CategorizationSubmission,
): FuzzinessPrediction[] {
  const prototypes = prototypesFor(set)

  return set.testItems.map((item) => {
    const { probabilities } = classifyWithPrototypeModel(
      item.features,
      prototypes,
      PREDICTION_GAMMA,
    )
    const normalizedFuzziness = round2(
      calculateNormalizedFuzziness(Object.values(probabilities), Object.keys(prototypes).length),
    )
    const predictedTypicalityModule = predictTypicalityFromProbabilities(
      probabilities,
      normalizedFuzziness,
    )
    const predictedRatingRosch = round2(8 - predictedTypicalityModule)
    const learnerRating = submission.typicalityRatings[item.id] ?? null

    return {
      stimulusId: item.id,
      label: item.label,
      category: item.category,
      predictedTypicalityModule,
      predictedRatingRosch,
      normalizedFuzziness,
      fuzzinessBand: classifyFuzzinessBand(normalizedFuzziness),
      learnerRating,
      ratingGap: learnerRating === null ? null : round2(learnerRating - predictedRatingRosch),
    }
  })
}

function classifiedTrials(set: CategorySet, submission: CategorizationSubmission) {
  return set.testItems
    .filter((item) => submission.classifications[item.id] != null)
    .map((item) => ({
      features: item.features,
      participantChoice: submission.classifications[item.id]!,
    }))
}

/**
 * CAT-510: the prototype-versus-exemplar comparison. Null until the learner has
 * classified something, because a comparison over zero trials says nothing.
 */
export function buildModelEvidence(
  set: CategorySet,
  submission: CategorizationSubmission,
): PrototypeVsExemplarComparison | null {
  const trials = classifiedTrials(set, submission)
  if (trials.length === 0) return null
  const exemplars = set.studyItems.map((item: Stimulus) => ({
    id: item.id,
    category: item.category,
    features: item.features,
  }))
  return comparePrototypeAndExemplarModels(trials, prototypesFor(set), exemplars)
}

/**
 * CAT-605: the COVIS dual-system session evaluation. Null until the learner has
 * classified something; the module can simulate without a learner, but the
 * studio should not present a simulation as a finding about this learner.
 */
export function buildDualSystemEvaluation(
  set: CategorySet,
  submission: CategorizationSubmission,
): CovisSessionEvaluation | null {
  if (classifiedTrials(set, submission).length === 0) return null
  return evaluateCovisSession(
    set.testItems.map((item) => ({
      id: item.id,
      features: item.features,
      correctCategory: item.category,
      participantChoice: submission.classifications[item.id],
    })),
  )
}

export function buildCategorizationDiagnostics(
  set: CategorySet,
  submission: CategorizationSubmission,
): CategorizationDiagnostics {
  return {
    fuzziness: buildFuzzinessPredictions(set, submission),
    modelEvidence: buildModelEvidence(set, submission),
    dualSystem: buildDualSystemEvaluation(set, submission),
  }
}

/**
 * CAT-707: a two-dimensional configuration for the set's test items. Positions
 * come from the item feature vectors (the studio collects no identification
 * task, so there is no confusion matrix to scale); the learner's classification
 * and rating ride along as point attributes for the overlay.
 */
export function buildCategorizationMap(
  set: CategorySet,
  submission: CategorizationSubmission,
  config?: Partial<MdsConfiguration>,
): CategorizationMap {
  const items = set.testItems
  const dissimilarity = featureVectorsToDissimilarity(items.map((item) => item.features))
  const result = performMultidimensionalScaling(dissimilarity, {
    targetDimensions: 2,
    ...config,
  })

  const points: CategorizationMapPoint[] = items.map((item, index) => {
    const coordinate = result.coordinates[index] ?? [0, 0]
    const classification = submission.classifications[item.id] ?? null
    return {
      stimulusId: item.id,
      label: item.label,
      category: item.category,
      x: round2(coordinate[0] ?? 0),
      y: round2(coordinate[1] ?? 0),
      classification,
      correct: classification === null ? null : classification === item.category,
      rating: submission.typicalityRatings[item.id] ?? null,
    }
  })

  return {
    setId: set.id,
    dimensionLabels: set.dimensionLabels,
    source: 'feature-vectors',
    points,
    stress: round2(result.stress),
    stressCategory: result.stressCategory,
    totalVarianceExplained: round2(result.totalVarianceExplained),
    iterations: result.iterations,
    converged: result.converged,
  }
}

/**
 * CAT-809: the six-card deck. Card parameters come from the diagnostics above,
 * so a borderline item and a crisp prototype item land on different stability
 * and difficulty, and the deck names the subsystem the learner appears to use.
 */
export function buildEnhancedCategorizationDeck(options: {
  set: CategorySet
  submission: CategorizationSubmission
  criBaseline: number
}): EnhancedCategorizationDeck {
  const { set, submission, criBaseline } = options
  const diagnostics = buildCategorizationDiagnostics(set, submission)
  const fuzzinessIndex =
    diagnostics.fuzziness.length > 0
      ? round2(
          diagnostics.fuzziness.reduce((sum, row) => sum + row.normalizedFuzziness, 0) /
            diagnostics.fuzziness.length,
        )
      : 0
  const borderlineStimuli = diagnostics.fuzziness
    .filter((row) => row.fuzzinessBand !== 'crisp' && row.fuzzinessBand !== 'low_fuzziness')
    .map((row) => row.stimulusId)

  return generateEnhancedCategorizationDeck({
    setId: set.id,
    setTitle: set.title,
    criBaseline,
    fuzzinessIndex,
    borderlineStimuli,
    dominantSystem: diagnostics.dualSystem?.bestFittingSystem,
  })
}
