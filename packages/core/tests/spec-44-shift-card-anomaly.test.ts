import { describe, expect, it } from 'vitest'
import { CALIBRATED_MISCONCEPTION_SCENARIOS } from '../src/conceptual-change/ontological-shift-engine'
import { generateFSRSConceptualShiftCards } from '../src/conceptual-change/ontological-shift-engine.schema'


const scenario = CALIBRATED_MISCONCEPTION_SCENARIOS[0]!

const diagnosis = {
  scenarioId: scenario.id,
  learnerBranch: scenario.naiveOntologicalBranch,
  targetBranch: scenario.targetOntologicalBranch,
  isOntologicalMismatch: true,
  discrepancyGap: 0.5,
  detectedPPrim: scenario.dominantPPrim,
  mentalModelStage: 'initial_naive_model' as const,
  posnerAccommodationIndex: 0.5,
  syntheticCompromiseRisk: 0.2,
  conceptualShiftReadiness: 0.4,
}

describe('44.1 conceptual shift cards: a scenario with no anomaly', () => {
  it('never writes the word undefined into a card answer', () => {
    const withoutAnomalies = { ...scenario, refutationalAnomalies: [] }
    const cards = generateFSRSConceptualShiftCards(withoutAnomalies, {
      ...diagnosis,
      scenarioId: withoutAnomalies.id,
    })

    expect(cards.length).toBeGreaterThan(0)
    for (const card of cards) {
      expect(card.answer).not.toContain('undefined')
      expect(card.answer).toContain('No refutational anomaly is recorded')
    }
  })

  it('keeps the recorded anomaly in the answer when there is one', () => {
    const cards = generateFSRSConceptualShiftCards(scenario, diagnosis)

    expect(cards[0]!.answer).toContain(scenario.refutationalAnomalies[0]!)
  })
})
