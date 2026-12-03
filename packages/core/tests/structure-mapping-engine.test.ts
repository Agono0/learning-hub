/**
 * @file structure-mapping-engine.test.ts
 * @description Unit tests for Gick & Holyoak (1980, 1983), Gentner (1983) and Novick (1988) Analogical Transfer & Structure Mapping Engine.
 */

import { describe, expect, it } from 'vitest'
import {
  ANALOGY_PASS_SYSTEMATICITY,
  ANALOGY_STRONG_SYSTEMATICITY,
  AnalogicalTransferSession,
  analogyEvaluateInputSchema,
  CALIBRATED_ANALOGICAL_SUITES,
  analogySuiteKeys,
  evaluateStructureMappingAttempt,
  unknownBaseAnalogError,
  exportAnalogicalToFSRSCards,
  SCHEMA_MATCH_TERM_CAP,
  structureMappingAttemptSchema,
  type StructureMappingAttempt,
} from '../src/analogy/structure-mapping-engine'

describe('Gentner (1983) Structure-Mapping & Systematicity Principle', () => {
  it('evaluates perfect relational mapping between military fortress and radiation oncology', () => {
    const suite = CALIBRATED_ANALOGICAL_SUITES.convergence_radiation_oncology!
    const base = suite.baseAnalogs[0]! // General and Fortress

    const attempt = {
      suiteId: suite.suiteId,
      selectedBaseAnalogId: base.id,
      entityMappings: [
        { baseEntityId: 'ent_fortress', targetEntityId: 'ent_tumor' },
        { baseEntityId: 'ent_mined_roads', targetEntityId: 'ent_healthy_tissue' },
        { baseEntityId: 'ent_army_force', targetEntityId: 'ent_radiation_ray' },
      ],
      predicateMappings: [
        { basePredicateId: 'pred_army_1', targetPredicateId: 'pred_rad_1' },
        { basePredicateId: 'pred_army_2', targetPredicateId: 'pred_rad_2' },
      ],
      articulatedConvergenceSchema:
        'Subdivide the total force into multiple low-intensity fractions to prevent damage to fragile intervening medium, and synchronize them to converge simultaneously on the central target.',
      confidenceScore: 5,
      timeSpentMs: 15000,
    }

    const telemetry = evaluateStructureMappingAttempt(suite, attempt)
    expect(telemetry.entityAlignmentAccuracy).toBe(1.0)
    expect(telemetry.predicatePreservationAccuracy).toBe(1.0)
    expect(telemetry.systematicityScore).toBe(100)
    expect(telemetry.schemaInductionMaturity).toBeGreaterThanOrEqual(70)
    expect(telemetry.spontaneousTransferProbability).toBeGreaterThanOrEqual(0.8)
    expect(telemetry.fsrsStabilityBonus).toBeGreaterThanOrEqual(2.0)
    expect(telemetry.feedbackMessage).toContain('Exceptional Structure Mapping')
    expect(telemetry.misalignedEntities.length).toBe(0)
  })

  it('detects misaligned entities and missing higher-order causal relations', () => {
    const suite = CALIBRATED_ANALOGICAL_SUITES.convergence_radiation_oncology!
    const base = suite.baseAnalogs[0]!

    // Novice mistakenly aligns fortress to healthy tissue based on surface "barrier" similarity
    const faultyAttempt = {
      suiteId: suite.suiteId,
      selectedBaseAnalogId: base.id,
      entityMappings: [
        { baseEntityId: 'ent_fortress', targetEntityId: 'ent_healthy_tissue' },
        { baseEntityId: 'ent_army_force', targetEntityId: 'ent_tumor' },
      ],
      predicateMappings: [],
      articulatedConvergenceSchema: 'Attack the tissue with soldiers.',
      confidenceScore: 3,
      timeSpentMs: 9000,
    }

    const telemetry = evaluateStructureMappingAttempt(suite, attemptWithFallback(faultyAttempt))
    expect(telemetry.entityAlignmentAccuracy).toBeLessThan(0.5)
    expect(telemetry.predicatePreservationAccuracy).toBe(0)
    expect(telemetry.systematicityScore).toBeLessThan(40)
    expect(telemetry.misalignedEntities).toContain('ent_fortress')
    expect(telemetry.missingPredicates.length).toBeGreaterThan(0)
  })

  it('validates hydraulic water loop mapping to electrical DC circuit (Ohm & Kirchhoff)', () => {
    const suite = CALIBRATED_ANALOGICAL_SUITES.hydraulic_electrical_conduction!
    const waterBase = suite.baseAnalogs[0]! // Pressurized Water Piping

    const attempt = {
      suiteId: suite.suiteId,
      selectedBaseAnalogId: waterBase.id,
      entityMappings: [
        { baseEntityId: 'ent_water_pump', targetEntityId: 'ent_battery' },
        { baseEntityId: 'ent_water_flow', targetEntityId: 'ent_electron_flow' },
        { baseEntityId: 'ent_pipe_constriction', targetEntityId: 'ent_resistor' },
      ],
      predicateMappings: [
        { basePredicateId: 'pred_water_1', targetPredicateId: 'pred_elec_1' },
        { basePredicateId: 'pred_water_2', targetPredicateId: 'pred_elec_2' },
      ],
      articulatedConvergenceSchema:
        'Continuous conserved flow is driven by driving potential gradient and impeded by constriction resistance according to proportional flux equilibrium.',
      confidenceScore: 5,
      timeSpentMs: 12000,
    }

    const telemetry = evaluateStructureMappingAttempt(suite, attempt)
    expect(telemetry.entityAlignmentAccuracy).toBe(1.0)
    expect(telemetry.systematicityScore).toBe(100)
    expect(telemetry.fsrsStabilityBonus).toBeGreaterThanOrEqual(2.0)
  })
})

describe('AnalogicalTransferSession State Machine & FSRS Flashcard Generation', () => {
  it('manages interactive session state and advances through multi-domain suites', () => {
    const session = new AnalogicalTransferSession()
    const suite1 = session.getCurrentSuite()!
    expect(suite1.suiteId).toBe('convergence_radiation_oncology')

    // Perform mapping
    session.setEntityMapping('ent_fortress', 'ent_tumor')
    session.setEntityMapping('ent_mined_roads', 'ent_healthy_tissue')
    session.setEntityMapping('ent_army_force', 'ent_radiation_ray')
    session.setPredicateMapping('pred_army_1', 'pred_rad_1')
    session.setPredicateMapping('pred_army_2', 'pred_rad_2')
    session.setSchemaText('Subdivide and converge sub-threshold forces from all directions.')

    const telemetry = session.evaluateCurrentMapping()
    expect(telemetry).not.toBeNull()
    expect(telemetry?.systematicityScore).toBe(100)
    expect(session.getState().completedSuiteIds).toContain('convergence_radiation_oncology')

    // Switch to another suite
    session.selectSuite('hydraulic_electrical_conduction')
    expect(session.getCurrentSuite()?.suiteId).toBe('hydraulic_electrical_conduction')
    expect(session.getSelectedBaseAnalog()?.id).toBe('base_water_pipes')
  })

  it('exports evaluated analogical transfer mappings into dual-domain FSRS review cards', () => {
    const session = new AnalogicalTransferSession()
    session.setEntityMapping('ent_fortress', 'ent_tumor')
    session.setEntityMapping('ent_mined_roads', 'ent_healthy_tissue')
    session.setEntityMapping('ent_army_force', 'ent_radiation_ray')
    session.setPredicateMapping('pred_army_1', 'pred_rad_1')
    session.setPredicateMapping('pred_army_2', 'pred_rad_2')
    session.setSchemaText('Subdivide and converge sub-threshold forces simultaneously.')
    session.evaluateCurrentMapping()

    const cards = exportAnalogicalToFSRSCards(session)
    expect(cards.length).toBe(1)

    const card = cards[0]!
    expect(card.front).toContain('Cross-Domain Analogical Transfer')
    expect(card.back).toContain('Convergence Schema')
    expect(card.back).toContain('Gentner Systematicity Score')
    expect(card.suggestedStabilityDays).toBeGreaterThan(6.0)
    expect(card.tags).toContain('analogical-transfer')
  })
})

function attemptWithFallback(partial: {
  suiteId: string
  selectedBaseAnalogId: string
  entityMappings: { baseEntityId: string; targetEntityId: string }[]
  predicateMappings: { basePredicateId: string; targetPredicateId: string }[]
  articulatedConvergenceSchema: string
  confidenceScore: number
  timeSpentMs: number
}) {
  return partial
}

/** A fully typed attempt; the fields a test does not care about get neutral values. */
function makeAttempt(
  overrides: Pick<StructureMappingAttempt, 'suiteId' | 'selectedBaseAnalogId'> &
    Partial<StructureMappingAttempt>,
): StructureMappingAttempt {
  return {
    entityMappings: [],
    predicateMappings: [],
    articulatedConvergenceSchema: '',
    confidenceScore: 3,
    timeSpentMs: 0,
    ...overrides,
  }
}

describe('APT-302 repeated pairs and APT-306 pass marks', () => {
  it('a repeated correct pair does not push accuracy or systematicity past their ranges', () => {
    const suite = CALIBRATED_ANALOGICAL_SUITES.convergence_radiation_oncology!
    const base = suite.baseAnalogs[0]!
    const pair = { baseEntityId: 'ent_fortress', targetEntityId: 'ent_tumor' }
    const t = evaluateStructureMappingAttempt(
      suite,
      makeAttempt({
        suiteId: suite.suiteId,
        selectedBaseAnalogId: base.id,
        entityMappings: [pair, pair, pair, pair],
        predicateMappings: [
          { basePredicateId: 'pred_army_1', targetPredicateId: 'pred_rad_1' },
          { basePredicateId: 'pred_army_2', targetPredicateId: 'pred_rad_2' },
        ],
        articulatedConvergenceSchema: '',
      }),
    )
    expect(t.entityAlignmentAccuracy).toBeLessThanOrEqual(1)
    expect(t.systematicityScore).toBeLessThanOrEqual(100)
    expect(t.fsrsStabilityBonus).toBeLessThanOrEqual(2.5)
  })

  it('a repeated wrong entry is reported once', () => {
    const suite = CALIBRATED_ANALOGICAL_SUITES.convergence_radiation_oncology!
    const wrong = { baseEntityId: 'ent_fortress', targetEntityId: 'ent_healthy_tissue' }
    const t = evaluateStructureMappingAttempt(
      suite,
      makeAttempt({
        suiteId: suite.suiteId,
        selectedBaseAnalogId: suite.baseAnalogs[0]!.id,
        entityMappings: [wrong, wrong],
        predicateMappings: [],
        articulatedConvergenceSchema: '',
      }),
    )
    expect(t.misalignedEntities).toEqual(['ent_fortress'])
  })

  it('the strong mark is above the pass mark', () => {
    expect(ANALOGY_STRONG_SYSTEMATICITY).toBeGreaterThan(ANALOGY_PASS_SYSTEMATICITY)
  })
  it('derives the suite keys from the bank instead of a hard-coded list (APT-802)', () => {
    const keys = analogySuiteKeys()
    expect(keys).toEqual(Object.keys(CALIBRATED_ANALOGICAL_SUITES))
    expect(keys.length).toBeGreaterThanOrEqual(3)
    // A fourth suite added to the bank must show up without editing callers.
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('reports an unknown base analog id and accepts a real one (APT-802)', () => {
    const suite = CALIBRATED_ANALOGICAL_SUITES['convergence_radiation_oncology']!
    const real = suite.baseAnalogs[0]!.id
    expect(unknownBaseAnalogError(suite, real)).toBeNull()
    const message = unknownBaseAnalogError(suite, 'military_raids')
    expect(message).toContain('military_raids')
    expect(message).toContain(suite.suiteId)
    expect(message).toContain(real)
  })
})

describe('APT-303 schema maturity cannot be gamed by copying the solution', () => {
  const suite = CALIBRATED_ANALOGICAL_SUITES.convergence_radiation_oncology!
  const base = suite.baseAnalogs[0]!
  const revealed = `${suite.convergenceSchema.abstractSolution} ${suite.convergenceSchema.abstractObstacle}`

  it('pasting the revealed solution on a zero-mapping attempt stays at the systematicity ceiling', () => {
    const t = evaluateStructureMappingAttempt(
      suite,
      makeAttempt({
        suiteId: suite.suiteId,
        selectedBaseAnalogId: base.id,
        entityMappings: [],
        predicateMappings: [],
        articulatedConvergenceSchema: revealed,
      }),
    )
    expect(t.systematicityScore).toBe(0)
    expect(t.schemaInductionMaturity).toBeLessThanOrEqual(40)
  })

  it('matching more than the term cap earns no extra maturity', () => {
    const correctEntities = Object.entries(suite.keyRelationalAlignments).map(
      ([baseEntityId, targetEntityId]) => ({ baseEntityId, targetEntityId }),
    )
    const correctPredicates = base.predicates.map((pred, index) => ({
      basePredicateId: pred.id,
      targetPredicateId: suite.targetProblem.predicates[index]!.id,
    }))
    const atCap = evaluateStructureMappingAttempt(
      suite,
      makeAttempt({
        suiteId: suite.suiteId,
        selectedBaseAnalogId: base.id,
        entityMappings: correctEntities,
        predicateMappings: correctPredicates,
        articulatedConvergenceSchema: revealed,
      }),
    )
    // Repeating the same terms many times must not push maturity past a single capped pass.
    const repeated = evaluateStructureMappingAttempt(
      suite,
      makeAttempt({
        suiteId: suite.suiteId,
        selectedBaseAnalogId: base.id,
        entityMappings: correctEntities,
        predicateMappings: correctPredicates,
        articulatedConvergenceSchema: `${revealed} ${revealed} ${revealed} ${revealed}`,
      }),
    )
    expect(repeated.schemaInductionMaturity).toBe(atCap.schemaInductionMaturity)
    expect(atCap.schemaInductionMaturity).toBeLessThanOrEqual(100)
    expect(SCHEMA_MATCH_TERM_CAP).toBe(8)
  })

  it('trailing punctuation and substring matches do not count as terms', () => {
    const punctuationOnly = evaluateStructureMappingAttempt(
      suite,
      makeAttempt({
        suiteId: suite.suiteId,
        selectedBaseAnalogId: base.id,
        entityMappings: [],
        predicateMappings: [],
        articulatedConvergenceSchema: 'synchronizations, synchroniz, fractionsssss',
      }),
    )
    expect(punctuationOnly.schemaInductionMaturity).toBe(0)
  })
})

describe('APT-304 confidence, elapsed time and disparity are reported, not assumed', () => {
  const suite = CALIBRATED_ANALOGICAL_SUITES.convergence_radiation_oncology!

  it('reports the stated confidence and a calibration gap against the achieved score', () => {
    const overconfident = evaluateStructureMappingAttempt(
      suite,
      makeAttempt({
        suiteId: suite.suiteId,
        selectedBaseAnalogId: suite.baseAnalogs[0]!.id,
        confidenceScore: 5,
        timeSpentMs: 42_000,
      }),
    )
    expect(overconfident.confidenceScore).toBe(5)
    expect(overconfident.timeSpentMs).toBe(42_000)
    expect(overconfident.calibrationGap).toBeGreaterThan(0.5)
    expect(overconfident.calibrationGap).toBeLessThanOrEqual(1)

    const calibrated = evaluateStructureMappingAttempt(
      suite,
      makeAttempt({
        suiteId: suite.suiteId,
        selectedBaseAnalogId: suite.baseAnalogs[0]!.id,
        confidenceScore: 1,
        timeSpentMs: 5_000,
      }),
    )
    expect(calibrated.calibrationGap).toBeLessThan(overconfident.calibrationGap)
  })

  it('derives surface disparity from the suite text instead of a fixed constant', () => {
    const values = Object.values(CALIBRATED_ANALOGICAL_SUITES).map((s) =>
      evaluateStructureMappingAttempt(
        s,
        makeAttempt({
          suiteId: s.suiteId,
          selectedBaseAnalogId: s.baseAnalogs[0]!.id,
        }),
      ),
    )
    const disparities = values.map((v) => v.surfaceFeatureDisparity)
    expect(new Set(disparities).size).toBeGreaterThan(1)
    for (const d of disparities) {
      expect(d).toBeGreaterThanOrEqual(0)
      expect(d).toBeLessThanOrEqual(1)
    }
  })

  it('the session measures elapsed time and carries the stated confidence', () => {
    const session = new AnalogicalTransferSession()
    session.setConfidence(4)
    session.setEntityMapping('ent_fortress', 'ent_tumor')
    session.setSchemaText('Subdivide the force into fractions.')
    const telemetry = session.evaluateCurrentMapping()
    expect(telemetry?.confidenceScore).toBe(4)
    expect(telemetry?.timeSpentMs).toBeGreaterThanOrEqual(0)
  })
})

describe('APT-306 one pass mark and APT-602 one attempt schema', () => {
  it('telemetry reports the single pass mark every surface judges against', () => {
    const suite = CALIBRATED_ANALOGICAL_SUITES.convergence_radiation_oncology!
    const t = evaluateStructureMappingAttempt(
      suite,
      makeAttempt({ suiteId: suite.suiteId, selectedBaseAnalogId: suite.baseAnalogs[0]!.id }),
    )
    expect(t.passMark).toBe(ANALOGY_PASS_SYSTEMATICITY)
    expect(t.passed).toBe(t.systematicityScore >= ANALOGY_PASS_SYSTEMATICITY)
  })

  it('a passing attempt marks its suite complete in the session', () => {
    const session = new AnalogicalTransferSession()
    const suite = session.getCurrentSuite()!
    for (const [baseEntityId, targetEntityId] of Object.entries(suite.keyRelationalAlignments)) {
      session.setEntityMapping(baseEntityId, targetEntityId)
    }
    const base = session.getSelectedBaseAnalog()!
    base.predicates.forEach((pred, index) => {
      const target = suite.targetProblem.predicates[index]
      if (target) session.setPredicateMapping(pred.id, target.id)
    })
    const telemetry = session.evaluateCurrentMapping()
    if (telemetry?.passed) {
      expect(session.getState().completedSuiteIds).toContain(suite.suiteId)
    } else {
      expect(session.getState().completedSuiteIds).not.toContain(suite.suiteId)
    }
  })

  it('the shared attempt schema rejects attempts the evaluator cannot score', () => {
    expect(analogyEvaluateInputSchema.safeParse({}).success).toBe(true)
    expect(
      analogyEvaluateInputSchema.safeParse({
        attempt: {
          suiteId: 'convergence_radiation_oncology',
          selectedBaseAnalogId: 'base_1',
          entityMappings: [],
          predicateMappings: [],
          articulatedConvergenceSchema: '',
          confidenceScore: 9,
          timeSpentMs: 1000,
        },
      }).success,
    ).toBe(false)
    expect(
      analogyEvaluateInputSchema.safeParse({
        attempt: {
          suiteId: 'convergence_radiation_oncology',
          selectedBaseAnalogId: 'base_1',
          entityMappings: [],
          predicateMappings: [],
          articulatedConvergenceSchema: '',
          confidenceScore: 3,
          timeSpentMs: 1000,
        },
      }).success,
    ).toBe(true)
  })
})

describe('APT-302 attempt schema rejects repeated base entity ids', () => {
  const attemptWith = (entityMappings: { baseEntityId: string; targetEntityId: string }[]) => ({
    suiteId: 'convergence_radiation_oncology',
    selectedBaseAnalogId: 'base_1',
    entityMappings,
    predicateMappings: [],
    articulatedConvergenceSchema: '',
    confidenceScore: 3,
    timeSpentMs: 1000,
  })

  it('rejects the same correct pair sent twice', () => {
    const pair = { baseEntityId: 'ent_fortress', targetEntityId: 'ent_tumor' }
    const result = structureMappingAttemptSchema.safeParse(attemptWith([pair, pair]))
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['entityMappings', 1, 'baseEntityId'])
    }
  })

  it('rejects one base entity mapped to two different targets', () => {
    const result = structureMappingAttemptSchema.safeParse(
      attemptWith([
        { baseEntityId: 'ent_fortress', targetEntityId: 'ent_tumor' },
        { baseEntityId: 'ent_fortress', targetEntityId: 'ent_dose' },
      ]),
    )
    expect(result.success).toBe(false)
  })

  it('still accepts distinct base entity ids, and the nested evaluate input inherits the rule', () => {
    expect(
      structureMappingAttemptSchema.safeParse(
        attemptWith([
          { baseEntityId: 'ent_fortress', targetEntityId: 'ent_tumor' },
          { baseEntityId: 'ent_army', targetEntityId: 'ent_dose' },
        ]),
      ).success,
    ).toBe(true)
    expect(
      analogyEvaluateInputSchema.safeParse({
        attempt: attemptWith([
          { baseEntityId: 'ent_fortress', targetEntityId: 'ent_tumor' },
          { baseEntityId: 'ent_fortress', targetEntityId: 'ent_tumor' },
        ]),
      }).success,
    ).toBe(false)
  })
})
