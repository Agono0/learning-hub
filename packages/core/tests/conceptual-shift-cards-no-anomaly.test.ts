import { describe, expect, it } from 'vitest'
import {
  CALIBRATED_MISCONCEPTION_SCENARIOS,
  type OntologicalDiagnosisResult,
} from '../src/conceptual-change'
import { generateFSRSConceptualShiftCards } from '../src/conceptual-change/ontological-shift-engine.schema'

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
      // #1064 (RSN-103) settled this: the section is never silently missing, it says plainly that
      // no anomaly is recorded, and it quotes none of the real scenario's anomalies.
      expect(card.answer).toContain(
        'Refutation of Direct Model:\nNo refutational anomaly is recorded',
      )
      for (const anomaly of CALIBRATED_MISCONCEPTION_SCENARIOS[0]!.refutationalAnomalies) {
        expect(card.answer).not.toContain(anomaly)
      }
    }
  })

  it('still quotes the refutation when the scenario has one', () => {
    const scenario = CALIBRATED_MISCONCEPTION_SCENARIOS[0]!
    const cards = generateFSRSConceptualShiftCards(scenario, diagnosis)

    expect(cards[0]!.answer).toContain('Refutation of Direct Model')
    expect(cards[0]!.answer).toContain(scenario.refutationalAnomalies[0]!)
  })
})
