import { describe, expect, it } from 'vitest'
import {
  CALIBRATED_MISCONCEPTION_SCENARIOS,
  generateFSRSConceptualShiftCards,
  type OntologicalDiagnosisResult,
} from '../src/conceptual-change'

const diagnosis: OntologicalDiagnosisResult = {
  scenarioId: 'test',
  learnerBranch: 'direct_process',
  targetBranch: 'emergent_process',
  isOntologicalMismatch: true,
  detectedPPrim: 'force_as_mover',
  discrepancyGap: 0.5,
  posnerAccommodationIndex: 0.5,
  syntheticCompromiseRisk: 0.2,
  conceptualShiftReadiness: 0.5,
  mentalModelStage: 'initial_naive_model',
}

describe('conceptual shift cards without a refutation', () => {
  it('never writes the word undefined into a card answer', () => {
    const scenario = { ...CALIBRATED_MISCONCEPTION_SCENARIOS[0]!, refutationalAnomalies: [] }
    const cards = generateFSRSConceptualShiftCards(scenario, diagnosis)

    expect(cards.length).toBeGreaterThan(0)
    for (const card of cards) {
      expect(card.answer).not.toContain('undefined')
      expect(card.answer).not.toContain('Refutation of Direct Model')
    }
  })

  it('still quotes the refutation when the scenario has one', () => {
    const scenario = CALIBRATED_MISCONCEPTION_SCENARIOS[0]!
    const cards = generateFSRSConceptualShiftCards(scenario, diagnosis)

    expect(cards[0]!.answer).toContain('Refutation of Direct Model')
    expect(cards[0]!.answer).toContain(scenario.refutationalAnomalies[0]!)
  })
})
