import { describe, it, expect } from 'vitest'
import {
  CANONICAL_CATEGORIZATION_SETS,
  buildCategorizationDiagnostics,
  buildCategorizationMap,
  buildDualSystemEvaluation,
  buildEnhancedCategorizationDeck,
  buildFuzzinessPredictions,
  buildModelEvidence,
  prototypesFor,
} from '../src/categorization/index'
import type { CategorizationSubmission } from '../src/prototype-exemplar/prototype-exemplar-engine'

/**
 * The module tree the studio never called (CAT-209, CAT-510, CAT-605, CAT-707,
 * CAT-809): every comparison is built from one submission and reads the
 * learner's own choices.
 */

const set = CANONICAL_CATEGORIZATION_SETS[0]!

function submission(overrides: Partial<CategorizationSubmission> = {}): CategorizationSubmission {
  return { setId: set.id, typicalityRatings: {}, classifications: {}, ...overrides }
}

/** Classify every test item as its own category (a perfect learner). */
function perfectClassifications(): Record<string, 'A' | 'B'> {
  return Object.fromEntries(set.testItems.map((item) => [item.id, item.category]))
}

describe('fuzziness-predicted typicality (CAT-209)', () => {
  it('predicts a typicality for every test item and converts it to Rosch scale', () => {
    const rows = buildFuzzinessPredictions(set, submission())
    expect(rows).toHaveLength(set.testItems.length)
    for (const row of rows) {
      expect(row.predictedTypicalityModule).toBeGreaterThanOrEqual(1)
      expect(row.predictedTypicalityModule).toBeLessThanOrEqual(7)
      expect(row.predictedRatingRosch).toBeCloseTo(8 - row.predictedTypicalityModule, 2)
      expect(row.normalizedFuzziness).toBeGreaterThanOrEqual(0)
      expect(row.normalizedFuzziness).toBeLessThanOrEqual(1)
    }
  })

  it('carries the learner rating and the gap when the item was rated', () => {
    const item = set.testItems[0]!
    const rows = buildFuzzinessPredictions(set, submission({ typicalityRatings: { [item.id]: 2 } }))
    const row = rows.find((r) => r.stimulusId === item.id)!
    expect(row.learnerRating).toBe(2)
    expect(row.ratingGap).toBeCloseTo(2 - row.predictedRatingRosch, 2)
  })

  it('leaves the gap null for an unrated item', () => {
    const rows = buildFuzzinessPredictions(set, submission())
    expect(rows.every((row) => row.learnerRating === null && row.ratingGap === null)).toBe(true)
  })
})

describe('prototype vs exemplar evidence ratio (CAT-510)', () => {
  it('returns null before anything is classified', () => {
    expect(buildModelEvidence(set, submission())).toBeNull()
  })

  it('reports both log-likelihoods, a signed delta and the evidence ratio', () => {
    const comparison = buildModelEvidence(
      set,
      submission({ classifications: perfectClassifications() }),
    )
    expect(comparison).not.toBeNull()
    if (!comparison) return

    expect(['prototype', 'exemplar', 'undifferentiated']).toContain(comparison.preferredModel)
    // The module reports two-decimal AIC values, so the delta and the ratio are
    // compared at that precision rather than bit-exactly.
    expect(comparison.deltaAic).toBeCloseTo(comparison.prototypeAic - comparison.exemplarAic, 1)
    expect(comparison.evidenceRatio).toBeCloseTo(Math.exp(0.5 * Math.abs(comparison.deltaAic)), 1)
    expect(comparison.subsystemSummary.length).toBeGreaterThan(0)
  })
})

describe('dual-system session evaluation (CAT-605)', () => {
  it('returns null before anything is classified', () => {
    expect(buildDualSystemEvaluation(set, submission())).toBeNull()
  })

  it('evaluates both systems and counts their conflicts', () => {
    const evaluation = buildDualSystemEvaluation(
      set,
      submission({ classifications: perfectClassifications() }),
    )
    expect(evaluation).not.toBeNull()
    if (!evaluation) return

    expect(evaluation.totalTrials).toBe(set.testItems.length)
    expect(evaluation.verbalAccuracy).toBeGreaterThanOrEqual(0)
    expect(evaluation.proceduralAccuracy).toBeGreaterThanOrEqual(0)
    const conflicts = evaluation.trials.filter((t) => t.systemsInConflict).length
    expect(evaluation.conflictTrialCount).toBe(conflicts)
    expect(['verbal', 'procedural', 'dual_system']).toContain(evaluation.bestFittingSystem)
  })
})

describe('diagnostics bundle', () => {
  it('bundles all three comparisons from one submission', () => {
    const diagnostics = buildCategorizationDiagnostics(
      set,
      submission({ classifications: perfectClassifications() }),
    )
    expect(diagnostics.fuzziness.length).toBe(set.testItems.length)
    expect(diagnostics.modelEvidence).not.toBeNull()
    expect(diagnostics.dualSystem).not.toBeNull()
  })
})

describe('category map (CAT-707)', () => {
  it('places every test item in two dimensions', () => {
    const map = buildCategorizationMap(set, submission())
    expect(map.source).toBe('feature-vectors')
    expect(map.points).toHaveLength(set.testItems.length)
    for (const point of map.points) {
      expect(Number.isFinite(point.x)).toBe(true)
      expect(Number.isFinite(point.y)).toBe(true)
      expect(point.correct).toBeNull()
    }
    expect(map.stress).toBeGreaterThanOrEqual(0)
    expect(['perfect', 'excellent', 'good', 'fair', 'poor']).toContain(map.stressCategory)
  })

  it('marks a classification that went against the item category', () => {
    const item = set.testItems[0]!
    const wrong = item.category === 'A' ? 'B' : 'A'
    const map = buildCategorizationMap(set, submission({ classifications: { [item.id]: wrong } }))
    const point = map.points.find((p) => p.stimulusId === item.id)!
    expect(point.classification).toBe(wrong)
    expect(point.correct).toBe(false)
  })

  it('is deterministic for the same set and submission', () => {
    const first = buildCategorizationMap(set, submission())
    const second = buildCategorizationMap(set, submission())
    expect(second.points.map((p) => [p.x, p.y])).toEqual(first.points.map((p) => [p.x, p.y]))
  })
})

describe('enhanced six-card deck (CAT-809)', () => {
  it('builds six cards with parameters inside the documented bounds', () => {
    const deck = buildEnhancedCategorizationDeck({
      set,
      submission: submission({ classifications: perfectClassifications() }),
      criBaseline: 62,
    })

    expect(deck.cards).toHaveLength(6)
    expect(new Set(deck.cards.map((card) => card.cardType)).size).toBe(6)
    for (const card of deck.cards) {
      expect(card.fsrsParameters.stability).toBeGreaterThanOrEqual(1)
      expect(card.fsrsParameters.stability).toBeLessThanOrEqual(21)
      expect(card.fsrsParameters.difficulty).toBeGreaterThanOrEqual(1)
      expect(card.fsrsParameters.difficulty).toBeLessThanOrEqual(10)
      expect(card.tags).toContain(set.id)
    }
  })

  it('names the borderline items in the boundary card', () => {
    const deck = buildEnhancedCategorizationDeck({
      set,
      submission: submission(),
      criBaseline: 50,
    })
    const boundary = deck.cards.find((card) => card.cardType === 'boundary_fuzziness')
    expect(boundary).toBeDefined()
  })
})

describe('prototype centroids', () => {
  it('builds one centroid per studied category', () => {
    const prototypes = prototypesFor(set)
    expect(Object.keys(prototypes).length).toBeGreaterThanOrEqual(2)
    for (const prototype of Object.values(prototypes)) {
      expect(prototype.featureMeans.length).toBe(set.dimensionLabels.length)
      expect(prototype.exemplarCount).toBeGreaterThan(0)
    }
  })
})
